export const ID_YOUTUBE = /^[\w-]{11}$/

// Solo se aceptan enlaces https o rutas propias de la web
export function urlSeguro(valor: unknown): string | null {
  if (typeof valor !== "string") return null
  const v = valor.trim()
  if (v.startsWith("/") && !v.startsWith("//")) return v
  try {
    return new URL(v).protocol === "https:" ? v : null
  } catch {
    return null
  }
}

// Enlaces externos (créditos): solo https, nunca rutas propias
export function urlExternoSeguro(valor: unknown): string | null {
  if (typeof valor !== "string") return null
  const v = valor.trim()
  if (v.length === 0 || v.length > 500) return null
  try {
    return new URL(v).protocol === "https:" ? v : null
  } catch {
    return null
  }
}

// Acepta el identificador suelto o un enlace de YouTube (watch, youtu.be, embed, shorts, live)
export function analizarIdYoutube(entrada: string): string | null {
  const v = entrada.trim()
  if (ID_YOUTUBE.test(v)) return v
  try {
    const u = new URL(v)
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "")
    let id: string | null = null

    if (host === "youtu.be") {
      id = u.pathname.slice(1).split("/")[0] ?? null
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") {
        id = u.searchParams.get("v")
      } else {
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)
        id = m ? m[1] : null
      }
    }
    return id && ID_YOUTUBE.test(id) ? id : null
  } catch {
    return null
  }
}