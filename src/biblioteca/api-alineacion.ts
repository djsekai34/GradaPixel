import { FunctionsHttpError } from "@supabase/supabase-js"
import { subirMultimedia } from "@/biblioteca/api"
import { MAXIMO_OPTIMIZADO, prepararEscudo, prepararCara, type ModoPreparacion } from "@/biblioteca/preparacion-imagen"
import { supabase } from "@/biblioteca/supabase"

export interface CoincidenciaJugador {
  id: string
  name: string
  team: string
  sport: string
  position: string
  number: string
  thumb: string | null
  cutout: string | null
}

async function leerError(e: unknown): Promise<string> {
  if (e instanceof FunctionsHttpError) {
    try {
      const cuerpo: unknown = await e.context.json()
      if (
        typeof cuerpo === "object" &&
        cuerpo !== null &&
        "error" in cuerpo &&
        typeof cuerpo.error === "string"
      ) {
        return cuerpo.error
      }
    } catch {
      // Sin detalle del servidor
    }
  }
  return "No se ha podido completar la acción. Inténtalo de nuevo."
}

async function llamar(cuerpo: Record<string, unknown>): Promise<unknown> {
  if (!supabase) throw new Error("Supabase no está configurado.")
  const { data: datos, error } = await supabase.functions.invoke("lineup-proxy", { body: cuerpo })
  if (error) throw new Error(await leerError(error))
  return datos
}

const texto = (v: unknown) => (typeof v === "string" ? v : "")
const enlace = (v: unknown) => (typeof v === "string" && v.startsWith("https://") ? v : null)

export async function buscarJugadores(nombre: string): Promise<CoincidenciaJugador[]> {
  const datos = await llamar({ action: "search-player", name: nombre })
  const lista =
    typeof datos === "object" && datos !== null && "players" in datos && Array.isArray(datos.players)
      ? (datos.players as unknown[])
      : []

  return lista.flatMap((elemento) => {
    if (typeof elemento !== "object" || elemento === null) return []
    const o = elemento as Record<string, unknown>
    const coincidencia: CoincidenciaJugador = {
      id: texto(o.id),
      name: texto(o.name),
      team: texto(o.team),
      sport: texto(o.sport),
      position: texto(o.position),
      number: texto(o.number),
      thumb: enlace(o.thumb),
      cutout: enlace(o.cutout),
    }
    // Solo interesan los que tienen alguna foto
    return coincidencia.name && (coincidencia.thumb || coincidencia.cutout) ? [coincidencia] : []
  })
}

// Si la foto ya está en tu almacenamiento, no hace falta copiarla otra vez
function esMultimediaPropia(url: string): boolean {
  const base = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "")
  return Boolean(base && url.startsWith(`${base}/storage/v1/object/public/`))
}

function aArchivo(blob: Blob, nombre: string): File {
  const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg"
  return new File([blob], `${nombre}.${ext}`, { type: blob.type })
}

async function preparar(blob: Blob, modo: ModoPreparacion): Promise<Blob> {
  try {
    return modo === "face" ? await prepararCara(blob) : await prepararEscudo(blob)
  } catch {
    throw new Error("No se ha podido procesar la foto. Prueba con otra imagen (JPG, PNG o WebP).")
  }
}

// Descarga una foto de cualquier web a través del servidor (las fotos de otras webs bloquean la descarga directa)
async function descargarBlob(urlImagen: string): Promise<Blob> {
  const datos = await llamar({ action: "image", url: urlImagen })
  const o = (typeof datos === "object" && datos !== null ? datos : {}) as Record<string, unknown>
  if (typeof o.contentType !== "string" || typeof o.base64 !== "string") {
    throw new Error("La foto recibida no es válida.")
  }
  const respuesta = await fetch(`data:${o.contentType};base64,${o.base64}`)
  return respuesta.blob()
}

const nombrePara = (modo: ModoPreparacion) => (modo === "face" ? "jugador" : "escudo")

// Pega un enlace: se descarga, se recorta/reduce y se guarda en tu almacenamiento
export async function importarImagen(urlImagen: string, modo: ModoPreparacion): Promise<string> {
  const url = urlImagen.trim()
  if (esMultimediaPropia(url)) return url

  const preparado = await preparar(await descargarBlob(url), modo)
  return subirMultimedia(aArchivo(preparado, nombrePara(modo)), "image")
}

// Sube un archivo de tu ordenador: se recorta/reduce y se guarda
export async function subirFoto(archivo: File, modo: ModoPreparacion): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
    throw new Error("Formato no permitido. Usa JPG, PNG o WebP.")
  }
  const preparado = await preparar(archivo, modo)
  return subirMultimedia(aArchivo(preparado, nombrePara(modo)), "image")
}

// Rehace una foto grande que ya está en tu almacenamiento. Devuelve null si ya estaba optimizada.
export async function optimizarImagenAlmacenada(url: string, modo: ModoPreparacion): Promise<string | null> {
  if (!esMultimediaPropia(url)) return null

  const resp = await fetch(url)
  if (!resp.ok) throw new Error("No se ha podido leer la foto.")
  const blob = await resp.blob()

  const mapaDeBits = await createImageBitmap(blob)
  const grande = Math.max(mapaDeBits.width, mapaDeBits.height) > MAXIMO_OPTIMIZADO
  mapaDeBits.close()
  if (!grande) return null

  const preparado = await preparar(blob, modo)
  return subirMultimedia(aArchivo(preparado, nombrePara(modo)), "image")
}