import { createClient } from "jsr:@supabase/supabase-js@2"
import { encodeBase64 } from "jsr:@std/encoding@1/base64"
import { entorno } from "../_compartido/configuracion.ts"
import { corsPara, json } from "../_compartido/http.ts"

// La clave gratuita es «3». Con una clave de pago, ponla en el secreto THESPORTSDB_KEY.
const CLAVE_API = (Deno.env.get("THESPORTSDB_KEY") ?? "3").trim()
const MAXIMO_BYTES_IMAGEN = 5 * 1024 * 1024
const TIPOS_IMAGEN = ["image/png", "image/jpeg", "image/webp"]
const MAXIMO_REDIRECCIONES = 3

class ErrorUsuario extends Error {
  status: number
  constructor(mensaje: string, estado: number) {
    super(mensaje)
    this.status = estado
  }
}

const texto = (v: unknown, maximo: number) => (typeof v === "string" ? v.slice(0, maximo) : "")

function urlHttps(v: unknown): string | null {
  try {
    const u = new URL(String(v))
    return u.protocol === "https:" ? u.href : null
  } catch {
    return null
  }
}

// Solo direcciones públicas de internet: nada de direcciones internas ni numéricas
function urlPublico(bruto: string): URL | null {
  let u: URL
  try {
    u = new URL(bruto)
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

async function leerLimitado(resp: Response, maximo: number): Promise<Uint8Array> {
  const declarado = Number(resp.headers.get("content-length") ?? 0)
  if (declarado > maximo) throw new ErrorUsuario("La foto pesa demasiado (máximo 5 MB).", 413)

  const lector = resp.body?.getReader()
  if (!lector) throw new ErrorUsuario("No se ha podido descargar la foto.", 502)

  const trozos: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done: hecho, value: valor } = await lector.read()
    if (hecho) break
    total += valor.length
    if (total > maximo) {
      await lector.cancel()
      throw new ErrorUsuario("La foto pesa demasiado (máximo 5 MB).", 413)
    }
    trozos.push(valor)
  }

  const salida = new Uint8Array(total)
  let desfase = 0
  for (const fragmento of trozos) {
    salida.set(fragmento, desfase)
    desfase += fragmento.length
  }
  return salida
}

async function descargarImagen(bruto: string): Promise<{ contentType: string; bytes: Uint8Array }> {
  let actual = bruto

  for (let salto = 0; salto <= MAXIMO_REDIRECCIONES; salto++) {
    const u = urlPublico(actual)
    if (!u) throw new ErrorUsuario("Esa dirección no está permitida.", 400)

    const resp = await fetch(u.href, {
      redirect: "manual", // cada redirección se revisa por separado
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; GradaPixel/1.0)", Accept: "image/*" },
    })

    if (resp.status >= 300 && resp.status < 400) {
      const ubicacion = resp.headers.get("location")
      if (!ubicacion) throw new ErrorUsuario("No se ha podido descargar la foto.", 502)
      actual = new URL(ubicacion, u).href
      continue
    }
    if (!resp.ok) throw new ErrorUsuario("No se ha podido descargar la foto.", 502)

    const tipoContenido = (resp.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    if (!TIPOS_IMAGEN.includes(tipoContenido)) {
      throw new ErrorUsuario("Solo se admiten fotos JPG, PNG o WebP.", 415)
    }

    const bytes = await leerLimitado(resp, MAXIMO_BYTES_IMAGEN)
    if (bytes.length === 0) throw new ErrorUsuario("La foto está vacía.", 502)
    return { contentType: tipoContenido, bytes }
  }

  throw new ErrorUsuario("La dirección redirige demasiadas veces.", 400)
}

Deno.serve(async (peticion) => {
  const cors = corsPara(peticion)
  if (peticion.method === "OPTIONS") return new Response("ok", { headers: cors })
  if (peticion.method !== "POST") return json({ error: "Método no permitido" }, 405, cors)

  try {
    // Solo un administrador con sesión iniciada
    const clienteUsuario = createClient(entorno.supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: peticion.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    })
    const { data: esAdmin, error: errorAdmin } = await clienteUsuario.rpc("is_admin")
    if (errorAdmin || esAdmin !== true) return json({ error: "No autorizado." }, 403, cors)

    let bruto: unknown
    try {
      bruto = await peticion.json()
    } catch {
      return json({ error: "Petición no válida." }, 400, cors)
    }
    const cuerpo = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>

    if (cuerpo.action === "search-player") {
      const nombre = texto(cuerpo.name, 60).trim()
      if (nombre.length < 2) return json({ error: "Escribe al menos 2 letras del nombre." }, 400, cors)

      const resp = await fetch(
        `https://www.thesportsdb.com/api/v1/json/${CLAVE_API}/searchplayers.php?p=${encodeURIComponent(nombre)}`
      )
      if (resp.status === 429) {
        return json({ error: "Demasiadas búsquedas seguidas. Espera un minuto." }, 429, cors)
      }
      if (!resp.ok) return json({ error: "El servicio de fotos no responde ahora mismo." }, 502, cors)

      const datos: unknown = await resp.json().catch(() => null)
      const lista =
        typeof datos === "object" && datos !== null && "player" in datos && Array.isArray(datos.player)
          ? (datos.player as Record<string, unknown>[])
          : []

      const jugadores = lista.slice(0, 8).map((p) => ({
        id: texto(p.idPlayer, 20),
        name: texto(p.strPlayer, 80),
        team: texto(p.strTeam, 80),
        sport: texto(p.strSport, 30),
        position: texto(p.strPosition, 40),
        number: texto(p.strNumber, 4),
        thumb: urlHttps(p.strThumb),
        cutout: urlHttps(p.strCutout),
      }))
      return json({ ok: true, players: jugadores }, 200, cors)
    }

    if (cuerpo.action === "image") {
      const url = typeof cuerpo.url === "string" ? cuerpo.url.trim() : ""
      if (!url) return json({ error: "Falta la dirección de la foto." }, 400, cors)

      const { contentType: tipoContenido, bytes } = await descargarImagen(url)
      return json({ ok: true, contentType: tipoContenido, base64: encodeBase64(bytes) }, 200, cors)
    }

    return json({ error: "Acción no válida." }, 400, cors)
  } catch (e) {
    if (e instanceof ErrorUsuario) return json({ error: e.message }, e.status, cors)
    console.error(e)
    return json({ error: "Ha ocurrido un error. Inténtalo de nuevo." }, 500, cors)
  }
})