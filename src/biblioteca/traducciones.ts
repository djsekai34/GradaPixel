import { FunctionsHttpError } from "@supabase/supabase-js"
import { analizarContenido } from "@/biblioteca/api"
import { supabase } from "@/biblioteca/supabase"
import type { BloqueContenido } from "@/tipos/articulo"

export interface TraduccionResumen {
  title: string
  excerpt: string
}

export interface TraduccionArticulo {
  title: string
  excerpt: string
  imageAlt: string
  content: BloqueContenido[]
}

export interface TraduccionAdmin {
  title: string
  excerpt: string
  auto: boolean
  updatedAt: string
}

function db() {
  if (!supabase) throw new Error("Supabase no está configurado.")
  return supabase
}

const cadena = (v: unknown) => (typeof v === "string" ? v : "")

// ---------- Web pública ----------

// Títulos y resúmenes en inglés de todos los artículos (para las tarjetas y la portada)
export async function obtenerResumenesTraduccion(): Promise<Map<string, TraduccionResumen>> {
  const { data: datos, error } = await db()
    .from("article_translations")
    .select("article_id,title,excerpt")
    .eq("lang", "en")
  if (error) throw error

  const mapa = new Map<string, TraduccionResumen>()
  for (const fila of Array.isArray(datos) ? (datos as Record<string, unknown>[]) : []) {
    const id = cadena(fila.article_id)
    if (id) mapa.set(id, { title: cadena(fila.title), excerpt: cadena(fila.excerpt) })
  }
  return mapa
}

// El artículo entero en inglés. El texto se revisa igual que el original antes de mostrarlo.
export async function obtenerTraduccionArticulo(idArticulo: string): Promise<TraduccionArticulo | null> {
  const { data: datos, error } = await db()
    .from("article_translations")
    .select("title,excerpt,image_alt,content")
    .eq("article_id", idArticulo)
    .eq("lang", "en")
    .maybeSingle()
  if (error) throw error
  if (!datos) return null

  const o = datos as Record<string, unknown>
  const titulo = cadena(o.title)
  if (!titulo) return null
  return { title: titulo, excerpt: cadena(o.excerpt), imageAlt: cadena(o.image_alt), content: analizarContenido(o.content) }
}

// ---------- Panel de administración ----------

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
  return "No se ha podido completar la traducción."
}

async function llamarFuncion(cuerpo: Record<string, unknown>): Promise<unknown> {
  const { data: datos, error } = await db().functions.invoke("translate-article", { body: cuerpo })
  if (error) throw new Error(await leerError(error))
  return datos
}

export async function traducirArticulo(
  idArticulo: string,
  forzar = false
): Promise<{ status: "translated" | "unchanged" }> {
  const datos = await llamarFuncion({ articleId: idArticulo, force: forzar })
  const inalterado =
    typeof datos === "object" && datos !== null && "status" in datos && datos.status === "unchanged"
  return { status: inalterado ? "unchanged" : "translated" }
}

export async function obtenerUsoTraduccion(): Promise<{ used: number; limit: number }> {
  const datos = await llamarFuncion({ action: "usage" })
  const o = (typeof datos === "object" && datos !== null ? datos : {}) as Record<string, unknown>
  return { used: Number(o.used ?? 0), limit: Number(o.limit ?? 0) }
}

export async function obtenerTraduccionAdmin(idArticulo: string): Promise<TraduccionAdmin | null> {
  const { data: datos, error } = await db()
    .from("article_translations")
    .select("title,excerpt,auto,updated_at")
    .eq("article_id", idArticulo)
    .eq("lang", "en")
    .maybeSingle()
  if (error) throw error
  if (!datos) return null

  const o = datos as Record<string, unknown>
  return {
    title: cadena(o.title),
    excerpt: cadena(o.excerpt),
    auto: o.auto === true,
    updatedAt: cadena(o.updated_at),
  }
}

export async function guardarEdicionesTraduccion(
  idArticulo: string,
  ediciones: { title: string; excerpt: string }
): Promise<void> {
  const { error } = await db()
    .from("article_translations")
    .update({
      title: ediciones.title.trim().slice(0, 400),
      excerpt: ediciones.excerpt.trim().slice(0, 1000),
      auto: false,
      updated_at: new Date().toISOString(),
    })
    .eq("article_id", idArticulo)
    .eq("lang", "en")
  if (error) throw error
}

export interface EstadoTraduccion {
  updatedAt: string
  outdated: boolean
}

// Qué artículos tienen traducción y si está al día (solo para el panel)
export async function obtenerEstadoTraduccion(): Promise<Map<string, EstadoTraduccion>> {
  const [traducciones, articulos] = await Promise.all([
    db().from("article_translations").select("article_id,updated_at,source_updated_at").eq("lang", "en"),
    db().from("articles").select("id,updated_at"),
  ])
  if (traducciones.error) throw traducciones.error
  if (articulos.error) throw articulos.error

  const lista = (datos: unknown) => (Array.isArray(datos) ? (datos as Record<string, unknown>[]) : [])

  const editado = new Map<string, string>()
  for (const r of lista(articulos.data)) editado.set(cadena(r.id), cadena(r.updated_at))

  const mapa = new Map<string, EstadoTraduccion>()
  for (const r of lista(traducciones.data)) {
    const id = cadena(r.article_id)
    if (!id) continue

    // Con traducciones antiguas (sin «source_updated_at») se compara con la fecha de la traducción
    const baseCalculo = Date.parse(cadena(r.source_updated_at) || cadena(r.updated_at))
    const editadoEn = Date.parse(editado.get(id) ?? "")
    const desactualizado = Number.isFinite(baseCalculo) && Number.isFinite(editadoEn) && editadoEn - baseCalculo > 1000

    mapa.set(id, { updatedAt: cadena(r.updated_at), outdated: desactualizado })
  }
  return mapa
}