import { FunctionsHttpError } from "@supabase/supabase-js"
import type { Clave } from "@/biblioteca/diccionario"
import { supabase } from "@/biblioteca/supabase"

// Un fallo de la newsletter. Si es de la propia web, lleva la clave de su mensaje (para traducirlo);
// si lo manda el servidor, lleva su texto tal cual.
export class ErrorBoletin extends Error {
  key: Clave | null
  constructor(mensaje: string, key: Clave | null = null) {
    super(mensaje)
    this.key = key
  }
}

async function aError(e: unknown): Promise<ErrorBoletin> {
  if (e instanceof FunctionsHttpError) {
    try {
      const cuerpo: unknown = await e.context.json()
      if (
        typeof cuerpo === "object" &&
        cuerpo !== null &&
        "error" in cuerpo &&
        typeof cuerpo.error === "string"
      ) {
        return new ErrorBoletin(cuerpo.error)
      }
    } catch {
      // Sin detalle del servidor
    }
  }
  return new ErrorBoletin(
    "No hemos podido completar la acción. Inténtalo de nuevo.",
    "newsletter.err.generic"
  )
}

async function llamar(
  fn: "newsletter" | "newsletter-notify",
  cuerpo: Record<string, unknown>
): Promise<unknown> {
  if (!supabase) {
    throw new ErrorBoletin(
      "La newsletter no está disponible ahora mismo.",
      "newsletter.err.unavailable"
    )
  }
  const { data: datos, error } = await supabase.functions.invoke(fn, { body: cuerpo })
  if (error) throw await aError(error)
  return datos
}

export async function suscribir(correo: string, consentimiento: boolean, sitioWeb: string): Promise<void> {
  await llamar("newsletter", { action: "subscribe", email: correo, consent: consentimiento, website: sitioWeb })
}

export async function confirmarSuscripcion(token: string): Promise<void> {
  await llamar("newsletter", { action: "confirm", token })
}

export async function darDeBaja(token: string): Promise<void> {
  await llamar("newsletter", { action: "unsubscribe", token })
}

export async function solicitarEnlaceBaja(correo: string): Promise<void> {
  await llamar("newsletter", { action: "request-unsubscribe", email: correo })
}

// ---------- Panel de administración ----------

export interface InformacionBoletin {
  sentAt: string | null
  auto: boolean // si el aviso saldrá solo cuando se publique
  active: number
  pending: number
}

export async function obtenerInformacionBoletin(idArticulo: string): Promise<InformacionBoletin> {
  if (!supabase) throw new Error("Supabase no está configurado")

  const [articulo, estadisticas] = await Promise.all([
    supabase
      .from("articles")
      .select("newsletter_sent_at,newsletter_auto")
      .eq("id", idArticulo)
      .maybeSingle(),
    supabase.rpc("newsletter_stats"),
  ])
  if (articulo.error) throw articulo.error
  if (estadisticas.error) throw estadisticas.error

  const fila: unknown = Array.isArray(estadisticas.data) ? estadisticas.data[0] : null
  const r = (fila ?? {}) as { active_count?: unknown; pending_count?: unknown }
  const a = (articulo.data ?? {}) as { newsletter_sent_at?: unknown; newsletter_auto?: unknown }

  return {
    sentAt: typeof a.newsletter_sent_at === "string" ? a.newsletter_sent_at : null,
    auto: a.newsletter_auto === true,
    active: Number(r.active_count ?? 0),
    pending: Number(r.pending_count ?? 0),
  }
}

export async function enviarBoletinArticulo(
  idArticulo: string
): Promise<{ sent: number; failed: number }> {
  const datos = await llamar("newsletter-notify", { articleId: idArticulo })
  const d = (typeof datos === "object" && datos !== null ? datos : {}) as {
    sent?: unknown
    failed?: unknown
  }
  return { sent: Number(d.sent ?? 0), failed: Number(d.failed ?? 0) }
}