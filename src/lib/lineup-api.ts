import { FunctionsHttpError } from "@supabase/supabase-js"
import { uploadMedia } from "@/lib/api"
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

// Descarga una foto de cualquier web a través del servidor y la guarda en tu almacenamiento.
// Hace falta para que la imagen final se pueda generar (las fotos de otras webs bloquean la descarga).
export async function importImage(imageUrl: string): Promise<string> {
  const url = imageUrl.trim()
  if (isOwnMedia(url)) return url

  const data = await call({ action: "image", url })
  const o = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>
  if (typeof o.contentType !== "string" || typeof o.base64 !== "string") {
    throw new Error("La foto recibida no es válida.")
  }

  const response = await fetch(`data:${o.contentType};base64,${o.base64}`)
  const blob = await response.blob()
  const ext = o.contentType === "image/png" ? "png" : o.contentType === "image/webp" ? "webp" : "jpg"
  return uploadMedia(new File([blob], `foto.${ext}`, { type: o.contentType }), "image")
}