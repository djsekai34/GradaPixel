// Prepara las fotos antes de guardarlas: las recorta (caras) y las reduce con buena calidad.
// Una foto de 2048 px mostrada en un círculo de 118 px se ve pixelada; a 512 px se ve nítida.

export type ModoPreparacion = "face" | "crest"

const TAMANO_CARA = 512
const MAXIMO_ESCUDO = 512

// Cuánto de la altura del recorte ocupa la cabeza. Más alto = cara más grande.
// Si las caras salen pequeñas, sube a 0,45; si salen cortadas, baja a 0,37.
const CABEZA_EN_MARCO = 0.41
// La cabeza es, más o menos, esta parte de la altura de una persona
const CABEZA_DE_CUERPO = 0.133

const UMBRAL_OPACO = 128 // por encima de esta opacidad, un píxel es parte del jugador
const UMBRAL_TRANSPARENTE = 16 // por debajo, es transparente
const TAMANO_MUESTRA = 320
// Una foto más pequeña que esto ya está optimizada
export const MAXIMO_OPTIMIZADO = 640

const limitar = (v: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, v))

function hacerLienzo(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

function contexto(c: HTMLCanvasElement, legible = false): CanvasRenderingContext2D {
  const ctx = c.getContext("2d", legible ? { willReadFrequently: true } : undefined)
  if (!ctx) throw new Error("Tu navegador no puede procesar la imagen.")
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  return ctx
}

// Reduce por pasos (a la mitad cada vez): así no se pierde nitidez ni salen dientes de sierra
function remuestrear(
  origen: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  salidaW: number,
  salidaH: number
): HTMLCanvasElement {
  let lienzoActual = hacerLienzo(sw, sh)
  contexto(lienzoActual).drawImage(origen, sx, sy, sw, sh, 0, 0, lienzoActual.width, lienzoActual.height)

  while (lienzoActual.width / 2 >= salidaW && lienzoActual.height / 2 >= salidaH) {
    const siguiente = hacerLienzo(Math.floor(lienzoActual.width / 2), Math.floor(lienzoActual.height / 2))
    contexto(siguiente).drawImage(lienzoActual, 0, 0, siguiente.width, siguiente.height)
    lienzoActual = siguiente
  }

  if (lienzoActual.width !== Math.round(salidaW) || lienzoActual.height !== Math.round(salidaH)) {
    const ultimo = hacerLienzo(salidaW, salidaH)
    contexto(ultimo).drawImage(lienzoActual, 0, 0, ultimo.width, ultimo.height)
    lienzoActual = ultimo
  }
  return lienzoActual
}

function aBlob(lienzo: HTMLCanvasElement, tipo: string): Promise<Blob> {
  return new Promise((resolver, rechazar) => {
    lienzo.toBlob(
      (blob) => (blob ? resolver(blob) : rechazar(new Error("No se ha podido procesar la foto."))),
      tipo,
      0.9
    )
  })
}

interface Analisis {
  cutout: boolean // la foto tiene fondo transparente (un recorte del jugador)
  box: { x: number; y: number; w: number; h: number } // el jugador, en píxeles originales
  xRange: (y0: number, y1: number) => [number, number] // dónde está el jugador entre dos alturas
}

function analizar(mapaDeBits: ImageBitmap): Analisis {
  const k = Math.min(1, TAMANO_MUESTRA / Math.max(mapaDeBits.width, mapaDeBits.height))
  const sw = Math.max(1, Math.round(mapaDeBits.width * k))
  const sh = Math.max(1, Math.round(mapaDeBits.height * k))
  const lienzo = hacerLienzo(sw, sh)
  const ctx = contexto(lienzo, true)
  ctx.drawImage(mapaDeBits, 0, 0, sw, sh)
  const { data: datos } = ctx.getImageData(0, 0, sw, sh)

  const filas = new Uint32Array(sh)
  const columnas = new Uint32Array(sw)
  let pixelesTransparentes = 0

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const alfa = datos[(y * sw + x) * 4 + 3]
      if (alfa >= UMBRAL_OPACO) {
        filas[y]++
        columnas[x]++
      }
      if (alfa < UMBRAL_TRANSPARENTE) pixelesTransparentes++
    }
  }

  // Unos pocos píxeles sueltos (marcas de agua, sombras) no cuentan como parte del jugador
  const minimoFila = Math.max(2, Math.round(sw * 0.004))
  const minimoColumna = Math.max(2, Math.round(sh * 0.004))
  const primero = (arreglo: Uint32Array, minimo: number) => arreglo.findIndex((v) => v >= minimo)
  const ultimo = (arreglo: Uint32Array, minimo: number) => {
    for (let i = arreglo.length - 1; i >= 0; i--) if (arreglo[i] >= minimo) return i
    return -1
  }

  const superior = primero(filas, minimoFila)
  const inferior = ultimo(filas, minimoFila)
  const izquierda = primero(columnas, minimoColumna)
  const derecha = ultimo(columnas, minimoColumna)

  const completo = { x: 0, y: 0, w: mapaDeBits.width, h: mapaDeBits.height }
  if (superior < 0 || inferior < 0 || izquierda < 0 || derecha < 0) {
    return { cutout: false, box: completo, xRange: () => [0, mapaDeBits.width] }
  }

  const fx = mapaDeBits.width / sw
  const fy = mapaDeBits.height / sh
  const caja = {
    x: izquierda * fx,
    y: superior * fy,
    w: (derecha - izquierda + 1) * fx,
    h: (inferior - superior + 1) * fy,
  }

  return {
    cutout: pixelesTransparentes / (sw * sh) > 0.08,
    box: caja,
    xRange: (y0, y1) => {
      const r0 = limitar(Math.floor(y0 / fy), 0, sh - 1)
      const r1 = limitar(Math.ceil(y1 / fy), 0, sh - 1)
      const banda = new Uint32Array(sw)
      for (let y = r0; y <= r1; y++) {
        for (let x = 0; x < sw; x++) {
          if (datos[(y * sw + x) * 4 + 3] >= UMBRAL_OPACO) banda[x]++
        }
      }
      const lo = banda.findIndex((v) => v >= 2)
      let hi = -1
      for (let x = sw - 1; x >= 0; x--) {
        if (banda[x] >= 2) {
          hi = x
          break
        }
      }
      return lo < 0 || hi < 0 ? [caja.x, caja.x + caja.w] : [lo * fx, (hi + 1) * fx]
    },
  }
}

// Foto de un jugador o entrenador: recorte cuadrado de la cabeza y los hombros
export async function prepararCara(blob: Blob): Promise<Blob> {
  const mapaDeBits = await createImageBitmap(blob)
  try {
    const W = mapaDeBits.width
    const H = mapaDeBits.height
    const a = analizar(mapaDeBits)

    let lado: number
    let sx: number
    let sy: number

    if (a.cutout) {
      // Recorte del jugador con fondo transparente.
      // Cuánto cuerpo sale: un busto (alto/ancho ≈ 1) o el jugador entero (≈ 2,6).
      const r = a.box.h / a.box.w
      const cuerpoMostrado = limitar(0.55 + (r - 1.1) * 0.3, 0.5, 1)
      // El recorte se mide para que la cabeza ocupe siempre lo mismo
      const proporcion = limitar(CABEZA_DE_CUERPO / cuerpoMostrado / CABEZA_EN_MARCO, 0.28, 0.65)

      lado = Math.min(a.box.w, a.box.h * proporcion)
      // Se centra en la cabeza, no en todo el cuerpo
      const [lo, hi] = a.xRange(a.box.y, a.box.y + lado * 0.4)
      sx = (lo + hi) / 2 - lado / 2
      sy = a.box.y - lado * 0.03
    } else if (H > W * 1.15) {
      // Foto vertical con fondo: la parte de arriba
      lado = W
      sx = 0
      sy = 0
    } else {
      // Foto casi cuadrada o apaisada: el centro
      lado = Math.min(W, H)
      sx = (W - lado) / 2
      sy = (H - lado) / 2
    }

    lado = Math.min(lado, W, H)
    sx = limitar(sx, 0, W - lado)
    sy = limitar(sy, 0, H - lado)

    // Nunca se amplía: si la foto es pequeña, se queda como está
    const salida = Math.min(TAMANO_CARA, Math.round(lado))
    const lienzo = remuestrear(mapaDeBits, Math.round(sx), Math.round(sy), Math.round(lado), Math.round(lado), salida, salida)
    return await aBlob(lienzo, "image/webp")
  } finally {
    mapaDeBits.close()
  }
}

// Escudo: se reduce sin recortar y conserva la transparencia
export async function prepararEscudo(blob: Blob): Promise<Blob> {
  const mapaDeBits = await createImageBitmap(blob)
  try {
    const k = Math.min(1, MAXIMO_ESCUDO / Math.max(mapaDeBits.width, mapaDeBits.height))
    const lienzo = remuestrear(mapaDeBits, 0, 0, mapaDeBits.width, mapaDeBits.height, mapaDeBits.width * k, mapaDeBits.height * k)
    return await aBlob(lienzo, "image/png")
  } finally {
    mapaDeBits.close()
  }
}