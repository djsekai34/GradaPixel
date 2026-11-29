import DOMPurify from "dompurify"

export const LONGITUD_MAXIMA_ENRIQUECIDO = 20_000

// Solo se permiten estas etiquetas y atributos: el resto se elimina
const ETIQUETAS_PERMITIDAS = ["p", "br", "strong", "em", "u", "s", "a", "ul", "ol", "li"]
const ATRIBUTO_PERMITIDO = ["href", "target", "rel"]

let listo = false
function configuracion() {
  if (listo) return
  listo = true
  // Los enlaces solo pueden ser https o mailto, y siempre se abren en pestaña nueva
  DOMPurify.addHook("afterSanitizeAttributes", (nodo) => {
    if (nodo instanceof Element && nodo.tagName === "A") {
      const href = nodo.getAttribute("href") ?? ""
      if (/^(?:https:\/\/|mailto:)/i.test(href)) {
        nodo.setAttribute("target", "_blank")
        nodo.setAttribute("rel", "noopener noreferrer")
      } else {
        nodo.removeAttribute("href")
        nodo.removeAttribute("target")
        nodo.removeAttribute("rel")
      }
    }
  })
}

// Limpia el HTML del texto enriquecido. Se usa al guardar, al leer de la base de datos y al mostrarlo.
export function sanearEnriquecido(html: string): string {
  configuracion()
  const entrada = html.length > LONGITUD_MAXIMA_ENRIQUECIDO ? html.slice(0, LONGITUD_MAXIMA_ENRIQUECIDO) : html
  return String(
    DOMPurify.sanitize(entrada, {
      ALLOWED_TAGS: ETIQUETAS_PERMITIDAS,
      ALLOWED_ATTR: ATRIBUTO_PERMITIDO,
      ALLOW_DATA_ATTR: false,
      ALLOWED_URI_REGEXP: /^(?:https:|mailto:)/i,
    })
  ).trim()
}

export function esHtmlVacio(html: string): boolean {
  return (
    html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim() === ""
  )
}

function escaparHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

// Convierte un párrafo antiguo (texto plano) en HTML para el editor
export function textoAHtml(texto: string): string {
  return texto
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escaparHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("")
}

// Mismo aspecto en el editor y en la web pública
export const claseTextoEnriquecido =
  "font-serif text-lg leading-8 [&_p]:mb-4 [&>p:last-child]:mb-0 [&_strong]:font-bold [&_em]:italic [&_u]:underline [&_s]:line-through [&_a]:text-azul [&_a]:underline [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_li_p]:mb-0 [&>ul:last-child]:mb-0 [&>ol:last-child]:mb-0"
