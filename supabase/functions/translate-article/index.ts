import { createClient } from "jsr:@supabase/supabase-js@2"
import { env } from "../_shared/config.ts"
import { corsFor, json, UUID } from "../_shared/http.ts"

const DEEPL_KEY = (Deno.env.get("DEEPL_API_KEY") ?? "").trim()
// Las claves gratuitas terminan en «:fx» y usan otra dirección
const DEEPL_URL = DEEPL_KEY.endsWith(":fx")
  ? "https://api-free.deepl.com/v2/translate"
  : "https://api.deepl.com/v2/translate"
const DEEPL_USAGE_URL = DEEPL_URL.replace("/translate", "/usage")

const MAX_CHARS_PER_ARTICLE = 100_000
const NUMERIC_ONLY = /^[\d\s.,:;%+\-–—/()€$£'"]+$/

const admin = createClient(env.supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
})

class DeepLError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function requestDeepl(chunk: string[], html: boolean, attempt = 0): Promise<string[]> {
  const res = await fetch(DEEPL_URL, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${DEEPL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: chunk,
      source_lang: "ES",
      target_lang: "EN-GB", // inglés británico: «fútbol» sale como «football»
      ...(html ? { tag_handling: "html" } : {}),
    }),
  })

  if (res.status === 429 && attempt < 2) {
    await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)))
    return requestDeepl(chunk, html, attempt + 1)
  }
  if (!res.ok) throw new DeepLError(`DeepL ${res.status}`, res.status)

  const data: unknown = await res.json()
  const list =
    typeof data === "object" && data !== null && "translations" in data && Array.isArray(data.translations)
      ? (data.translations as unknown[])
      : []
  if (list.length !== chunk.length) throw new DeepLError("Respuesta incompleta", 502)

  return list.map((t) =>
    typeof t === "object" && t !== null && "text" in t && typeof t.text === "string" ? t.text : ""
  )
}

// DeepL admite hasta 50 textos por petición: se envían en grupos
async function deepl(texts: string[], html: boolean): Promise<string[]> {
  const out: string[] = []
  let i = 0
  while (i < texts.length) {
    const chunk: string[] = []
    let size = 0
    while (i < texts.length && chunk.length < 40 && size + texts[i].length < 60_000) {
      chunk.push(texts[i])
      size += texts[i].length
      i++
    }
    if (chunk.length === 0) {
      chunk.push(texts[i])
      i++
    }
    out.push(...(await requestDeepl(chunk, html)))
  }
  return out
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

const KNOWN: Record<string, string> = {
  futbol: "Football",
  baloncesto: "Basketball",
  "lucha libre": "Wrestling",
  videojuegos: "Video games",
  motor: "Motorsport",
  esports: "Esports",
  tenis: "Tennis",
  ciclismo: "Cycling",
  opinion: "Opinion",
  entrevistas: "Interviews",
}
const plainKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

// Los nombres de las secciones que aún no tienen inglés se rellenan solos
async function syncCategories() {
  const { data, error } = await admin.from("categories").select("slug,name").is("name_en", null)
  if (error) throw error
  const rows = (data ?? []) as { slug: string; name: string }[]
  if (rows.length === 0) return

  const unknown = rows.filter((r) => !KNOWN[plainKey(r.name)])
  const translated = unknown.length > 0 ? await deepl(unknown.map((r) => r.name), false) : []
  const bySlug = new Map(unknown.map((r, i) => [r.slug, translated[i]]))

  for (const r of rows) {
    const en = KNOWN[plainKey(r.name)] ?? bySlug.get(r.slug) ?? ""
    if (en) await admin.from("categories").update({ name_en: en.slice(0, 80) }).eq("slug", r.slug)
  }
}

interface Item {
  text: string
  set: (value: string) => void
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

    if (!DEEPL_KEY) {
      return json({ error: "Falta DEEPL_API_KEY en los secretos de Supabase." }, 500, cors)
    }

    let raw: unknown
    try {
      raw = await req.json()
    } catch {
      return json({ error: "Petición no válida." }, 400, cors)
    }
    const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>

    // Cuánta cuota del mes se ha gastado
    if (body.action === "usage") {
      const res = await fetch(DEEPL_USAGE_URL, { headers: { Authorization: `DeepL-Auth-Key ${DEEPL_KEY}` } })
      if (!res.ok) return json({ error: "No se ha podido consultar el uso de DeepL." }, 502, cors)
      const d = ((await res.json()) ?? {}) as Record<string, unknown>
      return json(
        { ok: true, used: Number(d.character_count ?? 0), limit: Number(d.character_limit ?? 0) },
        200,
        cors
      )
    }

    const articleId = body.articleId
    if (typeof articleId !== "string" || !UUID.test(articleId)) {
      return json({ error: "Artículo no válido." }, 400, cors)
    }
    const force = body.force === true

    const { data: article, error: readError } = await admin
      .from("articles")
      .select("id,title,excerpt,image_alt,content,updated_at")
      .eq("id", articleId)
      .maybeSingle()
    if (readError) throw readError
    if (!article) return json({ error: "Artículo no encontrado." }, 404, cors)

    await syncCategories()

    // Si el texto no ha cambiado desde la última traducción, no se gasta nada
    const content: Record<string, unknown>[] = structuredClone(
      Array.isArray(article.content) ? article.content : []
    )
    const hash = await sha256(JSON.stringify([article.title, article.excerpt, article.image_alt, article.content]))

    if (!force) {
      const { data: existing } = await admin
        .from("article_translations")
        .select("source_hash")
        .eq("article_id", article.id)
        .eq("lang", "en")
        .maybeSingle()
      if (existing && existing.source_hash === hash) {
        // Aunque el texto no haya cambiado, se anota que la traducción está al día con la última edición
        await admin
          .from("article_translations")
          .update({ source_updated_at: article.updated_at })
          .eq("article_id", article.id)
          .eq("lang", "en")
        return json({ ok: true, status: "unchanged" }, 200, cors)
      }
    }

    // Se reúnen todos los textos que hay que traducir
    const result = {
      title: String(article.title ?? ""),
      excerpt: String(article.excerpt ?? ""),
      image_alt: String(article.image_alt ?? ""),
    }
    const plain: Item[] = []
    const html: Item[] = []

    const addPlain = (text: unknown, set: (v: string) => void) => {
      if (typeof text === "string" && text.trim() !== "" && !NUMERIC_ONLY.test(text.trim())) {
        plain.push({ text, set })
      }
    }

    addPlain(result.title, (v) => (result.title = v))
    addPlain(result.excerpt, (v) => (result.excerpt = v))
    addPlain(result.image_alt, (v) => (result.image_alt = v))

    for (const b of content) {
      const field = (key: string) => addPlain(b[key], (v) => (b[key] = v))
      switch (b.type) {
        case "richtext":
          if (typeof b.html === "string" && b.html.trim() !== "") {
            html.push({ text: b.html, set: (v) => (b.html = v) })
          }
          break
        case "paragraph":
        case "heading":
        case "quote":
          field("text") // el autor de una cita es un nombre: no se traduce
          break
        case "image":
          field("alt")
          field("caption")
          break
        case "video":
        case "upload-video":
          field("title")
          field("caption")
          break
        case "tweet":
          field("caption")
          break
        case "table":
          field("caption")
          if (Array.isArray(b.rows)) {
            for (const row of b.rows) {
              if (Array.isArray(row)) row.forEach((cell, c) => addPlain(cell, (v) => (row[c] = v)))
            }
          }
          break
        case "lineup":
          if (typeof b.lineup === "object" && b.lineup !== null) {
            const l = b.lineup as Record<string, unknown>
            addPlain(l.title, (v) => (l.title = v))
            addPlain(l.subtitle, (v) => (l.subtitle = v))
          }
          break
      }
    }

    const total = [...plain, ...html].reduce((n, item) => n + item.text.length, 0)
    if (total > MAX_CHARS_PER_ARTICLE) {
      return json({ error: "El artículo es demasiado largo para traducirlo de una vez." }, 413, cors)
    }

    const translatedPlain = await deepl(plain.map((i) => i.text), false)
    const translatedHtml = await deepl(html.map((i) => i.text), true)
    plain.forEach((item, i) => item.set(translatedPlain[i]))
    html.forEach((item, i) => item.set(translatedHtml[i]))

    const { error: saveError } = await admin.from("article_translations").upsert(
      {
        article_id: article.id,
        lang: "en",
        title: result.title.slice(0, 400),
        excerpt: result.excerpt.slice(0, 1000),
        image_alt: result.image_alt.slice(0, 400),
        content,
        source_hash: hash,
        source_updated_at: article.updated_at,
        auto: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "article_id,lang" }
    )
    if (saveError) throw saveError

    return json({ ok: true, status: "translated", characters: total }, 200, cors)
  } catch (e) {
    if (e instanceof DeepLError) {
      if (e.status === 456) {
        return json({ error: "Se ha agotado la cuota de traducción de DeepL de este mes." }, 429, cors)
      }
      if (e.status === 403) return json({ error: "La clave de DeepL no es válida." }, 502, cors)
    }
    console.error(e)
    return json({ error: "Ha ocurrido un error. Inténtalo de nuevo." }, 500, cors)
  }
})