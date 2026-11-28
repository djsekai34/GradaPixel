import { entorno } from "./configuracion.ts"

export interface CorreoSaliente {
  to: string
  subject: string
  html: string
  text: string
  headers?: Record<string, string>
}

export const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms))

export function escaparHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

// Envía un correo a través del intermediario de la web (que lo manda con Gmail)
async function intermediario(m: CorreoSaliente): Promise<void> {
  if (!entorno.relaySecret || !entorno.siteUrl) {
    throw new Error("Falta RELAY_SECRET o SITE_URL en los secretos de Supabase")
  }

  const resp = await fetch(entorno.relayUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-relay-secret": entorno.relaySecret },
    body: JSON.stringify({
      to: m.to,
      subject: m.subject,
      html: m.html,
      text: m.text,
      headers: m.headers,
    }),
  })

  if (!resp.ok) {
    const detalle = await resp.text().catch(() => "")
    throw new Error(`Envío ${resp.status}: ${detalle.slice(0, 300)}`)
  }
}

export async function enviarCorreo(m: CorreoSaliente): Promise<void> {
  await intermediario(m)
}

// Envía varios correos a la vez (de pocos en pocos) y cuenta cuántos salieron
export async function enviarMuchos(
  lista: CorreoSaliente[],
  concurrencia = 6
): Promise<{ sent: number; failed: number }> {
  let enviado = 0
  let fallido = 0
  let siguiente = 0

  async function trabajador() {
    while (true) {
      const i = siguiente++
      if (i >= lista.length) return
      try {
        await intermediario(lista[i])
        enviado++
      } catch (e) {
        fallido++
        console.error("Envío fallido", e)
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrencia, lista.length) }, trabajador))
  return { sent: enviado, failed: fallido }
}