import { FunctionsHttpError } from "@supabase/supabase-js"
import { parseContent } from "@/lib/api"
import { supabase } from "@/lib/supabase"
import type { ContentBlock } from "@/types/article"

export interface SummaryTranslation {
  title: string
  excerpt: string
}

export interface ArticleTranslation {
  title: string
  excerpt: string
  imageAlt: string
  content: ContentBlock[]
}

export interface AdminTranslation {
  title: string
  excerpt: string
  auto: boolean
  updatedAt: string
}

function db() {
  if (!supabase) throw new Error("Supabase no está configurado.")
  return supabase
}

const str = (v: unknown) => (typeof v === "string" ? v : "")

// ---------- Web pública ----------

// Títulos y resúmenes en inglés de todos los artículos (para las tarjetas y la portada)
export async function fetchTranslationSummaries(): Promise<Map<string, SummaryTranslation>> {
  const { data, error } = await db()
    .from("article_translations")
    .select("article_id,title,excerpt")
    .eq("lang", "en")
  if (error) throw error

  const map = new Map<string, SummaryTranslation>()
  for (const row of Array.isArray(data) ? (data as Record<string, unknown>[]) : []) {
    const id = str(row.article_id)
    if (id) map.set(id, { title: str(row.title), excerpt: str(row.excerpt) })
  }
  return map
}

// El artículo entero en inglés. El texto se revisa igual que el original antes de mostrarlo.
export async function fetchArticleTranslation(articleId: string): Promise<ArticleTranslation | null> {
  const { data, error } = await db()
    .from("article_translations")
    .select("title,excerpt,image_alt,content")
    .eq("article_id", articleId)
    .eq("lang", "en")
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  const o = data as Record<string, unknown>
  const title = str(o.title)
  if (!title) return null
  return { title, excerpt: str(o.excerpt), imageAlt: str(o.image_alt), content: parseContent(o.content) }
}

// ---------- Panel de administración ----------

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
  return "No se ha podido completar la traducción."
}

async function callFunction(body: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await db().functions.invoke("translate-article", { body })
  if (error) throw new Error(await readError(error))
  return data
}

export async function translateArticle(
  articleId: string,
  force = false
): Promise<{ status: "translated" | "unchanged" }> {
  const data = await callFunction({ articleId, force })
  const unchanged =
    typeof data === "object" && data !== null && "status" in data && data.status === "unchanged"
  return { status: unchanged ? "unchanged" : "translated" }
}

export async function fetchTranslationUsage(): Promise<{ used: number; limit: number }> {
  const data = await callFunction({ action: "usage" })
  const o = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>
  return { used: Number(o.used ?? 0), limit: Number(o.limit ?? 0) }
}

export async function fetchAdminTranslation(articleId: string): Promise<AdminTranslation | null> {
  const { data, error } = await db()
    .from("article_translations")
    .select("title,excerpt,auto,updated_at")
    .eq("article_id", articleId)
    .eq("lang", "en")
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  const o = data as Record<string, unknown>
  return {
    title: str(o.title),
    excerpt: str(o.excerpt),
    auto: o.auto === true,
    updatedAt: str(o.updated_at),
  }
}

export async function saveTranslationEdits(
  articleId: string,
  edits: { title: string; excerpt: string }
): Promise<void> {
  const { error } = await db()
    .from("article_translations")
    .update({
      title: edits.title.trim().slice(0, 400),
      excerpt: edits.excerpt.trim().slice(0, 1000),
      auto: false,
      updated_at: new Date().toISOString(),
    })
    .eq("article_id", articleId)
    .eq("lang", "en")
  if (error) throw error
}

export interface TranslationStatus {
  updatedAt: string
  outdated: boolean
}

// Qué artículos tienen traducción y si está al día (solo para el panel)
export async function fetchTranslationStatus(): Promise<Map<string, TranslationStatus>> {
  const [translations, articles] = await Promise.all([
    db().from("article_translations").select("article_id,updated_at,source_updated_at").eq("lang", "en"),
    db().from("articles").select("id,updated_at"),
  ])
  if (translations.error) throw translations.error
  if (articles.error) throw articles.error

  const list = (data: unknown) => (Array.isArray(data) ? (data as Record<string, unknown>[]) : [])

  const edited = new Map<string, string>()
  for (const r of list(articles.data)) edited.set(str(r.id), str(r.updated_at))

  const map = new Map<string, TranslationStatus>()
  for (const r of list(translations.data)) {
    const id = str(r.article_id)
    if (!id) continue

    // Con traducciones antiguas (sin «source_updated_at») se compara con la fecha de la traducción
    const basis = Date.parse(str(r.source_updated_at) || str(r.updated_at))
    const editedAt = Date.parse(edited.get(id) ?? "")
    const outdated = Number.isFinite(basis) && Number.isFinite(editedAt) && editedAt - basis > 1000

    map.set(id, { updatedAt: str(r.updated_at), outdated })
  }
  return map
}