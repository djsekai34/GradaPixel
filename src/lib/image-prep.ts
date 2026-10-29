// Prepara las fotos antes de guardarlas: las recorta (caras) y las reduce con buena calidad.
// Una foto de 2048 px mostrada en un círculo de 118 px se ve pixelada; a 512 px se ve nítida.

export type PrepMode = "face" | "crest"

const FACE_SIZE = 512
const CREST_MAX = 512

// Cuánto de la altura del recorte ocupa la cabeza. Más alto = cara más grande.
// Si las caras salen pequeñas, sube a 0,45; si salen cortadas, baja a 0,37.
const HEAD_IN_FRAME = 0.41
// La cabeza es, más o menos, esta parte de la altura de una persona
const HEAD_OF_BODY = 0.133

const SOLID = 128 // por encima de esta opacidad, un píxel es parte del jugador
const CLEAR = 16 // por debajo, es transparente
const SAMPLE = 320
// Una foto más pequeña que esto ya está optimizada
export const OPTIMIZED_MAX = 640

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

function context(c: HTMLCanvasElement, readable = false): CanvasRenderingContext2D {
  const ctx = c.getContext("2d", readable ? { willReadFrequently: true } : undefined)
  if (!ctx) throw new Error("Tu navegador no puede procesar la imagen.")
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  return ctx
}

// Reduce por pasos (a la mitad cada vez): así no se pierde nitidez ni salen dientes de sierra
function resample(
  src: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  outW: number,
  outH: number
): HTMLCanvasElement {
  let cur = makeCanvas(sw, sh)
  context(cur).drawImage(src, sx, sy, sw, sh, 0, 0, cur.width, cur.height)

  while (cur.width / 2 >= outW && cur.height / 2 >= outH) {
    const next = makeCanvas(Math.floor(cur.width / 2), Math.floor(cur.height / 2))
    context(next).drawImage(cur, 0, 0, next.width, next.height)
    cur = next
  }

  if (cur.width !== Math.round(outW) || cur.height !== Math.round(outH)) {
    const last = makeCanvas(outW, outH)
    context(last).drawImage(cur, 0, 0, last.width, last.height)
    cur = last
  }
  return cur
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No se ha podido procesar la foto."))),
      type,
      0.9
    )
  })
}

interface Analysis {
  cutout: boolean // la foto tiene fondo transparente (un recorte del jugador)
  box: { x: number; y: number; w: number; h: number } // el jugador, en píxeles originales
  xRange: (y0: number, y1: number) => [number, number] // dónde está el jugador entre dos alturas
}

function analyse(bitmap: ImageBitmap): Analysis {
  const k = Math.min(1, SAMPLE / Math.max(bitmap.width, bitmap.height))
  const sw = Math.max(1, Math.round(bitmap.width * k))
  const sh = Math.max(1, Math.round(bitmap.height * k))
  const canvas = makeCanvas(sw, sh)
  const ctx = context(canvas, true)
  ctx.drawImage(bitmap, 0, 0, sw, sh)
  const { data } = ctx.getImageData(0, 0, sw, sh)

  const rows = new Uint32Array(sh)
  const cols = new Uint32Array(sw)
  let clear = 0

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const alpha = data[(y * sw + x) * 4 + 3]
      if (alpha >= SOLID) {
        rows[y]++
        cols[x]++
      }
      if (alpha < CLEAR) clear++
    }
  }

  // Unos pocos píxeles sueltos (marcas de agua, sombras) no cuentan como parte del jugador
  const rowMin = Math.max(2, Math.round(sw * 0.004))
  const colMin = Math.max(2, Math.round(sh * 0.004))
  const first = (arr: Uint32Array, min: number) => arr.findIndex((v) => v >= min)
  const last = (arr: Uint32Array, min: number) => {
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i] >= min) return i
    return -1
  }

  const top = first(rows, rowMin)
  const bottom = last(rows, rowMin)
  const left = first(cols, colMin)
  const right = last(cols, colMin)

  const full = { x: 0, y: 0, w: bitmap.width, h: bitmap.height }
  if (top < 0 || bottom < 0 || left < 0 || right < 0) {
    return { cutout: false, box: full, xRange: () => [0, bitmap.width] }
  }

  const fx = bitmap.width / sw
  const fy = bitmap.height / sh
  const box = {
    x: left * fx,
    y: top * fy,
    w: (right - left + 1) * fx,
    h: (bottom - top + 1) * fy,
  }

  return {
    cutout: clear / (sw * sh) > 0.08,
    box,
    xRange: (y0, y1) => {
      const r0 = clamp(Math.floor(y0 / fy), 0, sh - 1)
      const r1 = clamp(Math.ceil(y1 / fy), 0, sh - 1)
      const band = new Uint32Array(sw)
      for (let y = r0; y <= r1; y++) {
        for (let x = 0; x < sw; x++) {
          if (data[(y * sw + x) * 4 + 3] >= SOLID) band[x]++
        }
      }
      const lo = band.findIndex((v) => v >= 2)
      let hi = -1
      for (let x = sw - 1; x >= 0; x--) {
        if (band[x] >= 2) {
          hi = x
          break
        }
      }
      return lo < 0 || hi < 0 ? [box.x, box.x + box.w] : [lo * fx, (hi + 1) * fx]
    },
  }
}

// Foto de un jugador o entrenador: recorte cuadrado de la cabeza y los hombros
export async function prepareFace(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  try {
    const W = bitmap.width
    const H = bitmap.height
    const a = analyse(bitmap)

    let side: number
    let sx: number
    let sy: number

    if (a.cutout) {
      // Recorte del jugador con fondo transparente.
      // Cuánto cuerpo sale: un busto (alto/ancho ≈ 1) o el jugador entero (≈ 2,6).
      const r = a.box.h / a.box.w
      const bodyShown = clamp(0.55 + (r - 1.1) * 0.3, 0.5, 1)
      // El recorte se mide para que la cabeza ocupe siempre lo mismo
      const ratio = clamp(HEAD_OF_BODY / bodyShown / HEAD_IN_FRAME, 0.28, 0.65)

      side = Math.min(a.box.w, a.box.h * ratio)
      // Se centra en la cabeza, no en todo el cuerpo
      const [lo, hi] = a.xRange(a.box.y, a.box.y + side * 0.4)
      sx = (lo + hi) / 2 - side / 2
      sy = a.box.y - side * 0.03
    } else if (H > W * 1.15) {
      // Foto vertical con fondo: la parte de arriba
      side = W
      sx = 0
      sy = 0
    } else {
      // Foto casi cuadrada o apaisada: el centro
      side = Math.min(W, H)
      sx = (W - side) / 2
      sy = (H - side) / 2
    }

    side = Math.min(side, W, H)
    sx = clamp(sx, 0, W - side)
    sy = clamp(sy, 0, H - side)

    // Nunca se amplía: si la foto es pequeña, se queda como está
    const out = Math.min(FACE_SIZE, Math.round(side))
    const canvas = resample(bitmap, Math.round(sx), Math.round(sy), Math.round(side), Math.round(side), out, out)
    return await toBlob(canvas, "image/webp")
  } finally {
    bitmap.close()
  }
}

// Escudo: se reduce sin recortar y conserva la transparencia
export async function prepareCrest(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  try {
    const k = Math.min(1, CREST_MAX / Math.max(bitmap.width, bitmap.height))
    const canvas = resample(bitmap, 0, 0, bitmap.width, bitmap.height, bitmap.width * k, bitmap.height * k)
    return await toBlob(canvas, "image/png")
  } finally {
    bitmap.close()
  }
}