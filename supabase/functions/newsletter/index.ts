import { createClient } from "jsr:@supabase/supabase-js@2"
import { entorno } from "../_compartido/configuracion.ts"
import { enviarCorreo } from "../_compartido/correo.ts"
import { corsPara, json, UUID } from "../_compartido/http.ts"
import { confirmarCorreo, correoEnlaceBaja } from "../_compartido/plantillas.ts"

const VERSION_CONSENTIMIENTO = "2026-10"
const ENFRIAMIENTO_MS = 5 * 60_000 // no reenviamos antes de 5 minutos
const CADUCIDAD_MS = 7 * 24 * 3600_000 // la confirmación caduca a los 7 días
const TOPE_POR_HORA = 100 // tope de correos de confirmación por hora (contra abusos)
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const admin = createClient(entorno.supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
})

const COLUMNAS = "id,email,status,confirm_token,unsub_token,last_email_at"

interface Suscriptor {
  id: string
  email: string
  status: string
  confirm_token: string
  unsub_token: string
  last_email_at: string | null
}

function normalizarCorreo(v: unknown): string | null {
  if (typeof v !== "string") return null
  const e = v.trim().toLowerCase()
  return e.length <= 254 && CORREO.test(e) ? e : null
}

async function buscarPorCorreo(correo: string): Promise<Suscriptor | null> {
  const { data: datos, error } = await admin
    .from("newsletter_subscribers")
    .select(COLUMNAS)
    .eq("email", correo)
    .maybeSingle()
  if (error) throw error
  return datos as Suscriptor | null
}

function notificadoRecientemente(s: Suscriptor): boolean {
  return s.last_email_at !== null && Date.now() - Date.parse(s.last_email_at) < ENFRIAMIENTO_MS
}

async function superaTopePorHora(): Promise<boolean> {
  const desdeFecha = new Date(Date.now() - 3600_000).toISOString()
  const { count: conteo, error } = await admin
    .from("newsletter_subscribers")
    .select("id", { count: "exact", head: true })
    .gt("last_email_at", desdeFecha)
  if (error) throw error
  return (conteo ?? 0) >= TOPE_POR_HORA
}

async function darDeBajaPorToken(token: string): Promise<boolean> {
  const { data: datos, error } = await admin
    .from("newsletter_subscribers")
    .select("id,status")
    .eq("unsub_token", token)
    .maybeSingle()
  if (error) throw error
  if (!datos) return false
  if (datos.status !== "unsubscribed") {
    const { error: e2 } = await admin
      .from("newsletter_subscribers")
  .update({
        status: "unsubscribed",
        unsubscribed_at: new Date().toISOString(),
        last_email_at: null,
      })      .eq("id", datos.id)
    if (e2) throw e2
  }
  return true
}

type Cors = Record<string, string>

async function suscribir(cuerpo: Record<string, unknown>, cors: Cors): Promise<Response> {
  // Campo trampa: los robots lo rellenan, las personas no lo ven
  if (typeof cuerpo.website === "string" && cuerpo.website !== "") return json({ ok: true }, 200, cors)

  if (cuerpo.consent !== true) return json({ error: "Debes aceptar para suscribirte." }, 400, cors)
  const correo = normalizarCorreo(cuerpo.email)
  if (!correo) return json({ error: "Escribe un correo válido." }, 400, cors)

  let sub = await buscarPorCorreo(correo)
  // Respuesta idéntica si ya existe: no se revela quién está suscrito
  if (sub?.status === "active") return json({ ok: true }, 200, cors)
  if (sub && notificadoRecientemente(sub)) return json({ ok: true }, 200, cors)

  if (await superaTopePorHora()) {
    return json({ error: "Hay demasiadas solicitudes ahora mismo. Inténtalo más tarde." }, 429, cors)
  }

  const ahora = new Date().toISOString()
  if (!sub) {
    const { data: datos, error } = await admin
      .from("newsletter_subscribers")
      .insert({ email: correo, consent_version: VERSION_CONSENTIMIENTO, last_email_at: ahora })
      .select(COLUMNAS)
      .single()
    if (error) {
      if (error.code === "23505") return json({ ok: true }, 200, cors)
      throw error
    }
    sub = datos as Suscriptor
  } else {
    const cambios =
      sub.status === "unsubscribed"
        ? {
            status: "pending",
            confirm_token: crypto.randomUUID(),
            consent_version: VERSION_CONSENTIMIENTO,
            last_email_at: ahora,
          }
        : { consent_version: VERSION_CONSENTIMIENTO, last_email_at: ahora }
    const { data: datos, error } = await admin
      .from("newsletter_subscribers")
      .update(cambios)
      .eq("id", sub.id)
      .select(COLUMNAS)
      .single()
    if (error) throw error
    sub = datos as Suscriptor
  }

  try {
    await enviarCorreo({
      to: correo,
      ...confirmarCorreo(`${entorno.siteUrl}/newsletter/confirmar?token=${sub.confirm_token}`),
    })
  } catch (e) {
    console.error("No se pudo enviar la confirmación", e)
    await admin.from("newsletter_subscribers").update({ last_email_at: null }).eq("id", sub.id)
    return json({ error: "No hemos podido enviar el correo. Inténtalo de nuevo." }, 502, cors)
  }

  return json({ ok: true }, 200, cors)
}

async function confirmar(cuerpo: Record<string, unknown>, cors: Cors): Promise<Response> {
  const token = cuerpo.token
  if (typeof token !== "string" || !UUID.test(token)) {
    return json({ error: "Enlace no válido." }, 400, cors)
  }

  const { data: datos, error } = await admin
    .from("newsletter_subscribers")
    .select("id,status,last_email_at")
    .eq("confirm_token", token)
    .maybeSingle()
  if (error) throw error

  if (!datos || datos.status === "unsubscribed") {
    return json({ error: "Enlace no válido o ya utilizado." }, 404, cors)
  }
  if (datos.status === "active") return json({ ok: true }, 200, cors)

  const enviadoEn = datos.last_email_at ? Date.parse(datos.last_email_at) : 0
  if (Date.now() - enviadoEn > CADUCIDAD_MS) {
    return json({ error: "El enlace ha caducado. Suscríbete de nuevo para recibir otro." }, 410, cors)
  }

  const { error: e2 } = await admin
    .from("newsletter_subscribers")
    .update({
      status: "active",
      confirmed_at: new Date().toISOString(),
      unsubscribed_at: null,
      last_email_at: null,
    })    .eq("id", datos.id)
  if (e2) throw e2
  return json({ ok: true }, 200, cors)
}

async function darDeBaja(cuerpo: Record<string, unknown>, cors: Cors): Promise<Response> {
  const token = cuerpo.token
  if (typeof token !== "string" || !UUID.test(token)) {
    return json({ error: "Enlace no válido." }, 400, cors)
  }
  // Si la fila ya se archivó, la persona ya está dada de baja: se responde igual
  await darDeBajaPorToken(token)
  return json({ ok: true }, 200, cors)
}

// Quien no tiene a mano un correo anterior pide aquí un enlace de baja
async function solicitarBaja(cuerpo: Record<string, unknown>, cors: Cors): Promise<Response> {
  const correo = normalizarCorreo(cuerpo.email)
  if (!correo) return json({ error: "Escribe un correo válido." }, 400, cors)

  const sub = await buscarPorCorreo(correo)
  if (sub?.status !== "active" || notificadoRecientemente(sub)) return json({ ok: true }, 200, cors)
  if (await superaTopePorHora()) {
    return json({ error: "Hay demasiadas solicitudes ahora mismo. Inténtalo más tarde." }, 429, cors)
  }

  await admin
    .from("newsletter_subscribers")
    .update({ last_email_at: new Date().toISOString() })
    .eq("id", sub.id)

  try {
    await enviarCorreo({
      to: correo,
      ...correoEnlaceBaja(`${entorno.siteUrl}/newsletter/baja?token=${sub.unsub_token}`),
    })
  } catch (e) {
    console.error("No se pudo enviar el enlace de baja", e)
    await admin.from("newsletter_subscribers").update({ last_email_at: null }).eq("id", sub.id)
    return json({ error: "No hemos podido enviar el correo. Inténtalo de nuevo." }, 502, cors)
  }
  return json({ ok: true }, 200, cors)
}

Deno.serve(async (peticion) => {
  const cors = corsPara(peticion)
  if (peticion.method === "OPTIONS") return new Response("ok", { headers: cors })

  try {
    const url = new URL(peticion.url)

    // Baja con un clic desde el propio cliente de correo (cabecera List-Unsubscribe)
    if (url.searchParams.get("action") === "one-click") {
      if (peticion.method !== "POST") return new Response("Método no permitido", { status: 405 })
      const token = url.searchParams.get("token") ?? ""
      if (UUID.test(token)) await darDeBajaPorToken(token)
      return new Response("ok", { status: 200 })
    }

    if (peticion.method !== "POST") return json({ error: "Método no permitido" }, 405, cors)

    let bruto: unknown
    try {
      bruto = await peticion.json()
    } catch {
      return json({ error: "Petición no válida." }, 400, cors)
    }
    if (typeof bruto !== "object" || bruto === null) return json({ error: "Petición no válida." }, 400, cors)
    const cuerpo = bruto as Record<string, unknown>

    switch (cuerpo.action) {
      case "subscribe":
        return await suscribir(cuerpo, cors)
      case "confirm":
        return await confirmar(cuerpo, cors)
      case "unsubscribe":
        return await darDeBaja(cuerpo, cors)
      case "request-unsubscribe":
        return await solicitarBaja(cuerpo, cors)
      default:
        return json({ error: "Acción no válida." }, 400, cors)
    }
  } catch (e) {
    console.error(e)
    return json({ error: "Ha ocurrido un error. Inténtalo de nuevo." }, 500, cors)
  }
})
