import { analizarUrlTuit } from "@/biblioteca/tuit"
import { urlSeguro } from "@/biblioteca/url"
import type { BloqueEditor } from "./bloques"

const VACIO = "(vacío)"

// Del HTML del texto con formato, solo el texto. El documento que crea DOMParser no ejecuta nada.
function plano(html: string): string {
  const documento = new DOMParser().parseFromString(html, "text/html")
  return (documento.body.textContent ?? "").replace(/\s+/g, " ").trim()
}

function cortar(texto: string, maximo = 100): string {
  const t = texto.trim()
  if (!t) return VACIO
  return t.length > maximo ? `${t.slice(0, maximo - 1).trimEnd()}…` : t
}

export interface ResumenBloque {
  text: string
  thumb: string | null
}

// Lo que se enseña cuando un bloque está achicado
export function resumir(b: BloqueEditor, emparejadoConPrevio = false, siguienteEsAlineacion = false): ResumenBloque {
  switch (b.type) {
    case "paragraph":
      return { text: cortar(b.text), thumb: null }
    case "richtext":
      return { text: cortar(plano(b.html)), thumb: null }
    case "heading":
      return { text: cortar(b.text), thumb: null }
    case "quote":
      return { text: cortar(`“${b.text.trim()}”${b.author?.trim() ? ` — ${b.author.trim()}` : ""}`), thumb: null }
    case "image":
      return { text: cortar(b.alt || b.caption || ""), thumb: urlSeguro(b.src) }
    case "video":
      return { text: cortar(b.title || b.youtubeId), thumb: null }
    case "upload-video":
      return { text: cortar(b.title || ""), thumb: null }
    case "table": {
      const filas = b.rows.length
      const columnas = b.rows[0]?.length ?? 0
      const tamano = `${filas} ${filas === 1 ? "fila" : "filas"} × ${columnas} ${columnas === 1 ? "columna" : "columnas"}`
      return { text: cortar(b.caption?.trim() ? `${tamano} · ${b.caption}` : tamano), thumb: null }
    }
    case "tweet": {
      const tuit = analizarUrlTuit(b.url)
      return { text: tuit ? `Tuit de @${tuit.user}` : cortar(b.url), thumb: null }
    }
    case "lineup": {
      const partes = [b.lineup.team.trim() || "Sin equipo", b.lineup.formation]
      if (b.lineup.title.trim()) partes.push(b.lineup.title.trim())
      let texto = partes.join(" · ")
      if (emparejadoConPrevio) texto += " · junto a la de arriba"
      else if (b.pairWithNext && siguienteEsAlineacion) texto += " · junto a la de abajo"
      return { text: cortar(texto), thumb: null }
    }
  }
    return { text: "", thumb: null }
}