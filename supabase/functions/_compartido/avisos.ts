import type { SupabaseClient } from "jsr:@supabase/supabase-js@2"
import { entorno } from "./configuracion.ts"
import { enviarMuchos, type CorreoSaliente } from "./correo.ts"
import { correoArticulo } from "./plantillas.ts"

// Con Gmail y el límite de tiempo de la función, más de esto no cabe en un solo envío
export const MAXIMO_DESTINATARIOS = 250

export type ResultadoAviso =
  | { ok: true; sent: number; failed: number }
  | { ok: false; status: number; error: string }

interface Destinatario {
  email: string
  unsub_token: string
}

async function suscriptoresActivos(admin: SupabaseClient): Promise<Destinatario[]> {
  const salida: Destinatario[] = []
  for (let desde = 0; ; desde += 1000) {
    const { data: datos, error } = await admin
      .from("newsletter_subscribers")
      .select("email,unsub_token")
      .eq("status", "active")
      .order("id")
      .range(desde, desde + 999)
    if (error) throw error
    salida.push(...((datos ?? []) as Destinatario[]))
    if (!datos || datos.length < 1000) break
  }
  return salida
}

async function liberarReserva(admin: SupabaseClient, id: string) {
  await admin.from("articles").update({ newsletter_sent_at: null }).eq("id", id)
}

export async function avisarArticulo(admin: SupabaseClient, idArticulo: string): Promise<ResultadoAviso> {
  // Se «reserva» el envío: si ya se envió, o no está publicado, no devuelve nada
  const reservadoEn = new Date().toISOString()
  const { data: articulo, error: errorReserva } = await admin
    .from("articles")
    .update({ newsletter_sent_at: reservadoEn })
    .eq("id", idArticulo)
    .eq("status", "published")
    .lte("published_at", reservadoEn)
    .is("newsletter_sent_at", null)
    .select("id,slug,title,excerpt,image_url,category_slug")
    .maybeSingle()
  if (errorReserva) throw errorReserva
  if (!articulo) {
    return { ok: false, status: 409, error: "Este artículo ya se avisó o todavía no está publicado." }
  }

  const suscriptores = await suscriptoresActivos(admin)
  if (suscriptores.length === 0) {
    await liberarReserva(admin, articulo.id)
    return { ok: true, sent: 0, failed: 0 }
  }
  if (suscriptores.length > MAXIMO_DESTINATARIOS) {
    await liberarReserva(admin, articulo.id)
    return {
      ok: false,
      status: 413,
      error: `Hay ${suscriptores.length} suscriptores y con el envío por Gmail el máximo es ${MAXIMO_DESTINATARIOS} de una vez. Hace falta un dominio propio para seguir creciendo.`,
    }
  }

  const { data: filaCategoria } = await admin
    .from("categories")
    .select("name,color")
    .eq("slug", articulo.category_slug)
    .maybeSingle()
  const categoria =
    filaCategoria && typeof filaCategoria.name === "string" && typeof filaCategoria.color === "string"
      ? { name: filaCategoria.name, color: filaCategoria.color }
      : null

  const urlArticulo = `${entorno.siteUrl}/articulo/${articulo.slug}`
  const urlImagen =
    typeof articulo.image_url === "string" && articulo.image_url.startsWith("https://")
      ? articulo.image_url
      : null

  const mensajes: CorreoSaliente[] = suscriptores.map((s) => {
    const urlBaja = `${entorno.siteUrl}/newsletter/baja?token=${s.unsub_token}`
    const unClic = `${entorno.supabaseUrl}/functions/v1/newsletter?action=one-click&token=${s.unsub_token}`
    return {
      to: s.email,
      ...correoArticulo({
        title: articulo.title,
        excerpt: articulo.excerpt ?? "",
        imageUrl: urlImagen,
        articleUrl: urlArticulo,
        unsubUrl: urlBaja,
        category: categoria,
      }),
      headers: {
        "List-Unsubscribe": `<${unClic}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }
  })

  const { sent: enviado, failed: fallido } = await enviarMuchos(mensajes)

  // Si no salió nada, se libera para poder reintentarlo
  if (enviado === 0) {
    await liberarReserva(admin, articulo.id)
    return {
      ok: false,
      status: 502,
      error: "No se ha podido enviar ningún correo. Revisa la configuración de envío.",
    }
  }

  return { ok: true, sent: enviado, failed: fallido }
}