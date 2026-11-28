import { FUENTE_PANTALLA } from "@/biblioteca/texto-alineacion"

let ctx: CanvasRenderingContext2D | null | undefined

// Cuánto mide un texto con la letra de la web, en píxeles
function medir(texto: string, tamano: number, cursiva: boolean, peso: number): number {
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d")
  if (!ctx) return texto.length * tamano * 0.6
  ctx.font = `${cursiva ? "italic " : ""}${peso} ${tamano}px ${FUENTE_PANTALLA}`
  return ctx.measureText(texto).width
}

// Tamaño de letra para que el texto quepa en una sola línea (nunca se corta)
export function ajustarEnUnaLinea(texto: string, base: number, maximoAncho: number, minimoEscala = 0.55): number {
  const limiteInferior = Math.max(8, Math.round(base * minimoEscala))
  for (let s = base; s >= limiteInferior; s--) {
    if (medir(texto, s, true, 700) <= maximoAncho) return s
  }
  return limiteInferior
}

// Elige la primera opción que quepa; si ninguna cabe, la última (más corta) con la letra más pequeña
export function ajustarMeta(
  opciones: string[],
  base: number,
  maximoAncho: number
): { text: string; size: number } {
  const lista = opciones.filter(Boolean)
  const limiteInferior = Math.max(8, Math.round(base * 0.75))
  for (const texto of lista) {
    for (let s = base; s >= limiteInferior; s--) {
      if (medir(texto, s, false, 600) <= maximoAncho) return { text: texto, size: s }
    }
  }
  return { text: lista[lista.length - 1] ?? "", size: limiteInferior }
}