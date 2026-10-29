import { useEffect, useState } from "react"

export const DISPLAY_FONT = "'Barlow Condensed', Impact, 'Arial Narrow', sans-serif"

let ctx: CanvasRenderingContext2D | null | undefined

// Cuánto mide un texto con la letra de la web, en píxeles
function measure(text: string, size: number): number {
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d")
  if (!ctx) return text.length * size * 0.62
  ctx.font = `italic 700 ${size}px ${DISPLAY_FONT}`
  return ctx.measureText(text).width
}

export interface NameFit {
  lines: string[]
  size: number
}

// Decide cómo se escribe un nombre para que quepa entero, sin cortarlo:
// primero se reduce un poco la letra, después pasa a dos líneas y, como último recurso, se reduce más.
export function fitName(name: string, base: number, maxWidth: number): NameFit {
  const text = name.trim().toUpperCase() || "—"
  const singleMin = Math.round(base * 0.8)

  for (let s = base; s >= singleMin; s--) {
    if (measure(text, s) <= maxWidth) return { lines: [text], size: s }
  }

  const words = text.split(/\s+/)
  if (words.length > 1) {
    // Se parte por el hueco que deja las dos líneas más parecidas
    let best: string[] | null = null
    let bestWidth = Infinity
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(" ")
      const b = words.slice(i).join(" ")
      const w = Math.max(measure(a, base), measure(b, base))
      if (w < bestWidth) {
        bestWidth = w
        best = [a, b]
      }
    }
    if (best) {
      const twoMin = Math.round(base * 0.72)
      for (let s = base; s >= twoMin; s--) {
        if (Math.max(measure(best[0], s), measure(best[1], s)) <= maxWidth) {
          return { lines: best, size: s }
        }
      }
      return { lines: best, size: twoMin }
    }
  }

  // Una sola palabra muy larga: se reduce la letra hasta que quepa
  const floor = Math.round(base * 0.6)
  for (let s = singleMin; s >= floor; s--) {
    if (measure(text, s) <= maxWidth) return { lines: [text], size: s }
  }
  return { lines: [text], size: floor }
}

// Vuelve a dibujar cuando la fuente ya está cargada, porque las medidas dependen de ella
export function useFontsReady(): void {
  const [, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    const fonts = document.fonts
    if (!fonts) return

    void Promise.all([
      fonts.load(`italic 700 24px ${DISPLAY_FONT}`).catch(() => undefined),
      fonts.ready,
    ]).then(() => {
      if (alive) setTick((t) => t + 1)
    })

    return () => {
      alive = false
    }
  }, [])
}