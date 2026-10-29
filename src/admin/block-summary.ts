import { parseTweetUrl } from "@/lib/tweet"
import { safeUrl } from "@/lib/url"
import type { EditorBlock } from "./blocks"

const EMPTY = "(vacío)"

// Del HTML del texto con formato, solo el texto. El documento que crea DOMParser no ejecuta nada.
function plain(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html")
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim()
}

function cut(text: string, max = 100): string {
  const t = text.trim()
  if (!t) return EMPTY
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}

export interface BlockSummary {
  text: string
  thumb: string | null
}

// Lo que se enseña cuando un bloque está achicado
export function summarize(b: EditorBlock, pairedWithPrev = false, nextIsLineup = false): BlockSummary {
  switch (b.type) {
    case "paragraph":
      return { text: cut(b.text), thumb: null }
    case "richtext":
      return { text: cut(plain(b.html)), thumb: null }
    case "heading":
      return { text: cut(b.text), thumb: null }
    case "quote":
      return { text: cut(`“${b.text.trim()}”${b.author?.trim() ? ` — ${b.author.trim()}` : ""}`), thumb: null }
    case "image":
      return { text: cut(b.alt || b.caption || ""), thumb: safeUrl(b.src) }
    case "video":
      return { text: cut(b.title || b.youtubeId), thumb: null }
    case "upload-video":
      return { text: cut(b.title || ""), thumb: null }
    case "table": {
      const rows = b.rows.length
      const cols = b.rows[0]?.length ?? 0
      const size = `${rows} ${rows === 1 ? "fila" : "filas"} × ${cols} ${cols === 1 ? "columna" : "columnas"}`
      return { text: cut(b.caption?.trim() ? `${size} · ${b.caption}` : size), thumb: null }
    }
    case "tweet": {
      const tweet = parseTweetUrl(b.url)
      return { text: tweet ? `Tuit de @${tweet.user}` : cut(b.url), thumb: null }
    }
    case "lineup": {
      const parts = [b.lineup.team.trim() || "Sin equipo", b.lineup.formation]
      if (b.lineup.title.trim()) parts.push(b.lineup.title.trim())
      let text = parts.join(" · ")
      if (pairedWithPrev) text += " · junto a la de arriba"
      else if (b.pairWithNext && nextIsLineup) text += " · junto a la de abajo"
      return { text: cut(text), thumb: null }
    }
  }
}