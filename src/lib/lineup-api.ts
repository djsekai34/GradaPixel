import { FunctionsHttpError } from "@supabase/supabase-js"
import { uploadMedia } from "@/lib/api"
import { OPTIMIZED_MAX, prepareCrest, prepareFace, type PrepMode } from "@/lib/image-prep"
import { supabase } from "@/lib/supabase"

export interface PlayerHit {
  id: string
  name: string
  team: string
  sport: string
  position: string
  number: string
  thumb: string | null
  cutout: string | null
}

async function readError(e: unknown): Promise<string> {
  if (e instanceof FunctionsHttpError) {
    try {
      const body: unknown = await e.context.json()
      if (
        typeof body === "object" &&
        body !== null &&
        "error" in body &&
        typeof body.error === "string"
      ) {
        return body.error
      }
    } catch {
      // Sin detalle del servidor
    }
  }
  return "No se ha podido completar la acción. Inténtalo de nuevo."
}

async function call(body: Record<string, unknown>): Promise<unknown> {
  if (!supabase) throw new Error("Supabase no está configurado.")
  const { data, error } = await supabase.functions.invoke("lineup-proxy", { body })
  if (error) throw new Error(await readError(error))
  return data
}

const text = (v: unknown) => (typeof v === "string" ? v : "")
const link = (v: unknown) => (typeof v === "string" && v.startsWith("https://") ? v : null)

export async function searchPlayers(name: string): Promise<PlayerHit[]> {
  const data = await call({ action: "search-player", name })
  const list =
    typeof data === "object" && data !== null && "players" in data && Array.isArray(data.players)
      ? (data.players as unknown[])
      : []

  return list.flatMap((item) => {
    if (typeof item !== "object" || item === null) return []
    const o = item as Record<string, unknown>
    const hit: PlayerHit = {
      id: text(o.id),
      name: text(o.name),
      team: text(o.team),
      sport: text(o.sport),
      position: text(o.position),
      number: text(o.number),
      thumb: link(o.thumb),
      cutout: link(o.cutout),
    }
    // Solo interesan los que tienen alguna foto
    return hit.name && (hit.thumb || hit.cutout) ? [hit] : []
  })
}

// Si la foto ya está en tu almacenamiento, no hace falta copiarla otra vez
function isOwnMedia(url: string): boolean {
  const base = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "")
  return Boolean(base && url.startsWith(`${base}/storage/v1/object/public/`))
}

function toFile(blob: Blob, name: string): File {
  const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg"
  return new File([blob], `${name}.${ext}`, { type: blob.type })
}

async function prepare(blob: Blob, mode: PrepMode): Promise<Blob> {
  try {
    return mode === "face" ? await prepareFace(blob) : await prepareCrest(blob)
  } catch {
    throw new Error("No se ha podido procesar la foto. Prueba con otra imagen (JPG, PNG o WebP).")
  }
}

// Descarga una foto de cualquier web a través del servidor (las fotos de otras webs bloquean la descarga directa)
async function downloadBlob(imageUrl: string): Promise<Blob> {
  const data = await call({ action: "image", url: imageUrl })
  const o = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>
  if (typeof o.contentType !== "string" || typeof o.base64 !== "string") {
    throw new Error("La foto recibida no es válida.")
  }
  const response = await fetch(`data:${o.contentType};base64,${o.base64}`)
  return response.blob()
}

const nameFor = (mode: PrepMode) => (mode === "face" ? "jugador" : "escudo")

// Pega un enlace: se descarga, se recorta/reduce y se guarda en tu almacenamiento
export async function importImage(imageUrl: string, mode: PrepMode): Promise<string> {
  const url = imageUrl.trim()
  if (isOwnMedia(url)) return url

  const prepared = await prepare(await downloadBlob(url), mode)
  return uploadMedia(toFile(prepared, nameFor(mode)), "image")
}

// Sube un archivo de tu ordenador: se recorta/reduce y se guarda
export async function uploadPhoto(file: File, mode: PrepMode): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Formato no permitido. Usa JPG, PNG o WebP.")
  }
  const prepared = await prepare(file, mode)
  return uploadMedia(toFile(prepared, nameFor(mode)), "image")
}

// Rehace una foto grande que ya está en tu almacenamiento. Devuelve null si ya estaba optimizada.
export async function optimizeStoredImage(url: string, mode: PrepMode): Promise<string | null> {
  if (!isOwnMedia(url)) return null

  const res = await fetch(url)
  if (!res.ok) throw new Error("No se ha podido leer la foto.")
  const blob = await res.blob()

  const bitmap = await createImageBitmap(blob)
  const big = Math.max(bitmap.width, bitmap.height) > OPTIMIZED_MAX
  bitmap.close()
  if (!big) return null

  const prepared = await prepare(blob, mode)
  return uploadMedia(toFile(prepared, nameFor(mode)), "image")
}