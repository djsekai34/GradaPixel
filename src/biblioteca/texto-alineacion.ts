import { useEffect, useState } from "react"

export const FUENTE_PANTALLA = "'Barlow Condensed', Impact, 'Arial Narrow', sans-serif"

let ctx: CanvasRenderingContext2D | null | undefined

// Cuánto mide un texto con la letra de la web, en píxeles
function medir(texto: string, tamano: number): number {
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d")
  if (!ctx) return texto.length * tamano * 0.62
  ctx.font = `italic 700 ${tamano}px ${FUENTE_PANTALLA}`
  return ctx.measureText(texto).width
}

export interface AjusteNombre {
  lines: string[]
  size: number
}

// Decide cómo se escribe un nombre para que quepa entero, sin cortarlo:
// primero se reduce un poco la letra, después pasa a dos líneas y, como último recurso, se reduce más.
export function ajustarNombre(nombre: string, base: number, maximoAncho: number): AjusteNombre {
  const texto = nombre.trim().toUpperCase() || "—"
  const minimoUnaLinea = Math.round(base * 0.8)

  for (let s = base; s >= minimoUnaLinea; s--) {
    if (medir(texto, s) <= maximoAncho) return { lines: [texto], size: s }
  }

  const palabras = texto.split(/\s+/)
  if (palabras.length > 1) {
    // Se parte por el hueco que deja las dos líneas más parecidas
    let mejor: string[] | null = null
    let anchoMejor = Infinity
    for (let i = 1; i < palabras.length; i++) {
      const a = palabras.slice(0, i).join(" ")
      const b = palabras.slice(i).join(" ")
      const w = Math.max(medir(a, base), medir(b, base))
      if (w < anchoMejor) {
        anchoMejor = w
        mejor = [a, b]
      }
    }
    if (mejor) {
      const minimoDosLineas = Math.round(base * 0.72)
      for (let s = base; s >= minimoDosLineas; s--) {
        if (Math.max(medir(mejor[0], s), medir(mejor[1], s)) <= maximoAncho) {
          return { lines: mejor, size: s }
        }
      }
      return { lines: mejor, size: minimoDosLineas }
    }
  }

  // Una sola palabra muy larga: se reduce la letra hasta que quepa
  const limiteInferior = Math.round(base * 0.6)
  for (let s = minimoUnaLinea; s >= limiteInferior; s--) {
    if (medir(texto, s) <= maximoAncho) return { lines: [texto], size: s }
  }
  return { lines: [texto], size: limiteInferior }
}

// Vuelve a dibujar cuando la fuente ya está cargada, porque las medidas dependen de ella
export function useFuentesListas(): void {
  const [, establecerTic] = useState(0)

  useEffect(() => {
    let vivo = true
    const fuentes = document.fonts
    if (!fuentes) return

    void Promise.all([
      fuentes.load(`italic 700 24px ${FUENTE_PANTALLA}`).catch(() => undefined),
      fuentes.ready,
    ]).then(() => {
      if (vivo) establecerTic((t) => t + 1)
    })

    return () => {
      vivo = false
    }
  }, [])
}