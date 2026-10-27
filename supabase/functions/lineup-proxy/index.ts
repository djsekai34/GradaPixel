import { createClient } from "jsr:@supabase/supabase-js@2"
import { encodeBase64 } from "jsr:@std/encoding@1/base64"
import { env } from "../_shared/config.ts"
import { corsFor, json } from "../_shared/http.ts"

// La clave gratuita es «3». Con una clave de pago, ponla en el secreto THESPORTSDB_KEY.
const API_KEY = (Deno.env.get("THESPORTSDB_KEY") ?? "3").trim()
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"]
const MAX_REDIRECTS = 3

class UserError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "")

function httpsUrl(v: unknown): string | null {
  try {
    const u = new URL(String(v))
    return u.protocol === "https:" ? u.href : null
  } catch {
    return null
  }
}

// Solo direcciones públicas de internet: nada de direcciones internas ni numéricas
function publicUrl(raw: string): URL | null {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== "https:" || u.username || u.password) return null
  if (u.port !== "" && u.port !== "443") return null

  const host = u.hostname.toLowerCase()
  if (!host.includes(".") || host.endsWith(".")) return null
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null // dirección IPv4
  if (host.includes(":") || host.startsWith("[")) return null // dirección IPv6
  if (/(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/.test(host)) return null
  return u
}

async function readLimited(res: Response, max: number): Promise<Uint8Array> {
  const declared = Number(res.headers.get("content-length") ?? 0)
  if (declared > max) throw new UserError("La foto pesa demasiado (máximo 5 MB).", 413)

  const reader = res.body?.getReader()
  if (!reader) throw new UserError("No se ha podido descargar la foto.", 502)

  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    if (total > max) {
      await reader.cancel()
      throw new UserError("La foto pesa demasiado (máximo 5 MB).", 413)
    }
    chunks.push(value)
  }

  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

async function downloadImage(raw: string): Promise<{ contentType: string; bytes: Uint8Array }> {
  let current = raw

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = publicUrl(current)
    if (!u) throw new UserError("Esa dirección no está permitida.", 400)

    const res = await fetch(u.href, {
      redirect: "manual", // cada redirección se revisa por separado
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; GradaPixel/1.0)", Accept: "image/*" },
    })

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location")
      if (!location) throw new UserError("No se ha podido descargar la foto.", 502)
      current = new URL(location, u).href
      continue
    }
    if (!res.ok) throw new UserError("No se ha podido descargar la foto.", 502)

    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    if (!IMAGE_TYPES.includes(contentType)) {
      throw new UserError("Solo se admiten fotos JPG, PNG o WebP.", 415)
    }

    const bytes = await readLimited(res, MAX_IMAGE_BYTES)
    if (bytes.length === 0) throw new UserError("La foto está vacía.", 502)
    return { contentType, bytes }
  }

  throw new UserError("La dirección redirige demasiadas veces.", 400)
}

Deno.serve(async (req) => {
  const cors = corsFor(req)
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, cors)

  try {
    // Solo un administrador con sesión iniciada
    const userClient = createClient(env.supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    })
    const { data: isAdmin, error: adminError } = await userClient.rpc("is_admin")
    if (adminError || isAdmin !== true) return json({ error: "No autorizado." }, 403, cors)

    let raw: unknown
    try {
      raw = await req.json()
    } catch {
      return json({ error: "Petición no válida." }, 400, cors)
    }
    const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>

    if (body.action === "search-player") {
      const name = text(body.name, 60).trim()
      if (name.length < 2) return json({ error: "Escribe al menos 2 letras del nombre." }, 400, cors)

      const res = await fetch(
        `https://www.thesportsdb.com/api/v1/json/${API_KEY}/searchplayers.php?p=${encodeURIComponent(name)}`
      )
      if (res.status === 429) {
        return json({ error: "Demasiadas búsquedas seguidas. Espera un minuto." }, 429, cors)
      }
      if (!res.ok) return json({ error: "El servicio de fotos no responde ahora mismo." }, 502, cors)

      const data: unknown = await res.json().catch(() => null)
      const list =
        typeof data === "object" && data !== null && "player" in data && Array.isArray(data.player)
          ? (data.player as Record<string, unknown>[])
          : []

      const players = list.slice(0, 8).map((p) => ({
        id: text(p.idPlayer, 20),
        name: text(p.strPlayer, 80),
        team: text(p.strTeam, 80),
        sport: text(p.strSport, 30),
        position: text(p.strPosition, 40),
        number: text(p.strNumber, 4),
        thumb: httpsUrl(p.strThumb),
        cutout: httpsUrl(p.strCutout),
      }))
      return json({ ok: true, players }, 200, cors)
    }

    if (body.action === "image") {
      const url = typeof body.url === "string" ? body.url.trim() : ""
      if (!url) return json({ error: "Falta la dirección de la foto." }, 400, cors)

      const { contentType, bytes } = await downloadImage(url)
      return json({ ok: true, contentType, base64: encodeBase64(bytes) }, 200, cors)
    }

    return json({ error: "Acción no válida." }, 400, cors)
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, e.status, cors)
    console.error(e)
    return json({ error: "Ha ocurrido un error. Inténtalo de nuevo." }, 500, cors)
  }
})