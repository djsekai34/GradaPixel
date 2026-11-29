import { createClient } from "jsr:@supabase/supabase-js@2"
import { entorno } from "../_compartido/configuracion.ts"
import { corsPara, json, UUID } from "../_compartido/http.ts"

const CLAVE_DEEPL = (Deno.env.get("DEEPL_API_KEY") ?? "").trim()
// Las claves gratuitas terminan en «:fx» y usan otra dirección
const URL_DEEPL = CLAVE_DEEPL.endsWith(":fx")
  ? "https://api-free.deepl.com/v2/translate"
  : "https://api.deepl.com/v2/translate"
const URL_USO_DEEPL = URL_DEEPL.replace("/translate", "/usage")

const MAXIMO_CARACTERES_POR_ARTICULO = 100_000
const SOLO_NUMERICO = /^[\d\s.,:;%+\-–—/()€$£'"]+$/

const admin = createClient(entorno.supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
})

class ErrorDeepL extends Error {
  status: number
  constructor(mensaje: string, estado: number) {
    super(mensaje)
    this.status = estado
  }
}

async function solicitarDeepl(fragmento: string[], html: boolean, intento = 0): Promise<string[]> {
  const resp = await fetch(URL_DEEPL, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${CLAVE_DEEPL}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: fragmento,
      source_lang: "ES",
      target_lang: "EN-GB", // inglés británico: «fútbol» sale como «football»
      ...(html ? { tag_handling: "html" } : {}),
    }),
  })

  if (resp.status === 429 && intento < 2) {
    await new Promise((resolver) => setTimeout(resolver, 1500 * (intento + 1)))
    return solicitarDeepl(fragmento, html, intento + 1)
  }
  if (!resp.ok) throw new ErrorDeepL(`DeepL ${resp.status}`, resp.status)

  const datos: unknown = await resp.json()
  const lista =
    typeof datos === "object" && datos !== null && "translations" in datos && Array.isArray(datos.translations)
      ? (datos.translations as unknown[])
      : []
  if (lista.length !== fragmento.length) throw new ErrorDeepL("Respuesta incompleta", 502)

  return lista.map((t) =>
    typeof t === "object" && t !== null && "text" in t && typeof t.text === "string" ? t.text : ""
  )
}

// DeepL admite hasta 50 textos por petición: se envían en grupos
async function deepl(textos: string[], html: boolean): Promise<string[]> {
  const salida: string[] = []
  let i = 0
  while (i < textos.length) {
    const fragmento: string[] = []
    let tamano = 0
    while (i < textos.length && fragmento.length < 40 && tamano + textos[i].length < 60_000) {
      fragmento.push(textos[i])
      tamano += textos[i].length
      i++
    }
    if (fragmento.length === 0) {
      fragmento.push(textos[i])
      i++
    }
    salida.push(...(await solicitarDeepl(fragmento, html)))
  }
  return salida
}

async function sha256(texto: string): Promise<string> {
  const resumenCriptografico = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto))
  return Array.from(new Uint8Array(resumenCriptografico))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

const CONOCIDOS: Record<string, string> = {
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
const clavePlana = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

// Los nombres de las secciones que aún no tienen inglés se rellenan solos
async function sincronizarCategorias() {
  const { data: datos, error } = await admin.from("categories").select("slug,name").is("name_en", null)
  if (error) throw error
  const filas = (datos ?? []) as { slug: string; name: string }[]
  if (filas.length === 0) return

  const desconocido = filas.filter((r) => !CONOCIDOS[clavePlana(r.name)])
  const traducido = desconocido.length > 0 ? await deepl(desconocido.map((r) => r.name), false) : []
  const porSlug = new Map(desconocido.map((r, i) => [r.slug, traducido[i]]))

  for (const r of filas) {
    const en = CONOCIDOS[clavePlana(r.name)] ?? porSlug.get(r.slug) ?? ""
    if (en) await admin.from("categories").update({ name_en: en.slice(0, 80) }).eq("slug", r.slug)
  }
}

interface Elemento {
  text: string
  set: (valor: string) => void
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

    if (!CLAVE_DEEPL) {
      return json({ error: "Falta DEEPL_API_KEY en los secretos de Supabase." }, 500, cors)
    }

    let bruto: unknown
    try {
      bruto = await peticion.json()
    } catch {
      return json({ error: "Petición no válida." }, 400, cors)
    }
    const cuerpo = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>

    // Cuánta cuota del mes se ha gastado
    if (cuerpo.action === "usage") {
      const resp = await fetch(URL_USO_DEEPL, { headers: { Authorization: `DeepL-Auth-Key ${CLAVE_DEEPL}` } })
      if (!resp.ok) return json({ error: "No se ha podido consultar el uso de DeepL." }, 502, cors)
      const d = ((await resp.json()) ?? {}) as Record<string, unknown>
      return json(
        { ok: true, used: Number(d.character_count ?? 0), limit: Number(d.character_limit ?? 0) },
        200,
        cors
      )
    }

    const idArticulo = cuerpo.articleId
    if (typeof idArticulo !== "string" || !UUID.test(idArticulo)) {
      return json({ error: "Artículo no válido." }, 400, cors)
    }
    const forzar = cuerpo.force === true

    const { data: articulo, error: leerError } = await admin
      .from("articles")
      .select("id,title,excerpt,image_alt,content,updated_at")
      .eq("id", idArticulo)
      .maybeSingle()
    if (leerError) throw leerError
    if (!articulo) return json({ error: "Artículo no encontrado." }, 404, cors)

    await sincronizarCategorias()

    // Si el texto no ha cambiado desde la última traducción, no se gasta nada
    const contenido: Record<string, unknown>[] = structuredClone(
      Array.isArray(articulo.content) ? articulo.content : []
    )
    const huella = await sha256(JSON.stringify([articulo.title, articulo.excerpt, articulo.image_alt, articulo.content]))

    if (!forzar) {
      const { data: existente } = await admin
        .from("article_translations")
        .select("source_hash")
        .eq("article_id", articulo.id)
        .eq("lang", "en")
        .maybeSingle()
      if (existente && existente.source_hash === huella) {
        // Aunque el texto no haya cambiado, se anota que la traducción está al día con la última edición
        await admin
          .from("article_translations")
          .update({ source_updated_at: articulo.updated_at })
          .eq("article_id", articulo.id)
          .eq("lang", "en")
        return json({ ok: true, status: "unchanged" }, 200, cors)
      }
    }

    // Se reúnen todos los textos que hay que traducir
    const resultado = {
      title: String(articulo.title ?? ""),
      excerpt: String(articulo.excerpt ?? ""),
      image_alt: String(articulo.image_alt ?? ""),
    }
    const plano: Elemento[] = []
    const html: Elemento[] = []

    const agregarPlano = (texto: unknown, establecer: (v: string) => void) => {
      if (typeof texto === "string" && texto.trim() !== "" && !SOLO_NUMERICO.test(texto.trim())) {
        plano.push({ text: texto, set: establecer })
      }
    }

    agregarPlano(resultado.title, (v) => (resultado.title = v))
    agregarPlano(resultado.excerpt, (v) => (resultado.excerpt = v))
    agregarPlano(resultado.image_alt, (v) => (resultado.image_alt = v))

    for (const b of contenido) {
      const campo = (key: string) => agregarPlano(b[key], (v) => (b[key] = v))
      switch (b.type) {
        case "richtext":
          if (typeof b.html === "string" && b.html.trim() !== "") {
            html.push({ text: b.html, set: (v) => (b.html = v) })
          }
          break
        case "paragraph":
        case "heading":
        case "quote":
          campo("text") // el autor de una cita es un nombre: no se traduce
          break
        case "image":
          campo("alt")
          campo("caption")
          break
        case "video":
        case "upload-video":
          campo("title")
          campo("caption")
          break
        case "tweet":
          campo("caption")
          break
        case "table":
          campo("caption")
          if (Array.isArray(b.rows)) {
            for (const fila of b.rows) {
              if (Array.isArray(fila)) fila.forEach((celda, c) => agregarPlano(celda, (v) => (fila[c] = v)))
            }
          }
          break
        case "lineup":
          if (typeof b.lineup === "object" && b.lineup !== null) {
            const l = b.lineup as Record<string, unknown>
            agregarPlano(l.title, (v) => (l.title = v))
            agregarPlano(l.subtitle, (v) => (l.subtitle = v))
          }
          break

                  case "grid":
          if (typeof b.grid === "object" && b.grid !== null) {
            const g = b.grid as Record<string, unknown>
            agregarPlano(g.title, (v) => (g.title = v))
            agregarPlano(g.subtitle, (v) => (g.subtitle = v))
          }
          break
      }
    }

    const total = [...plano, ...html].reduce((n, elemento) => n + elemento.text.length, 0)
    if (total > MAXIMO_CARACTERES_POR_ARTICULO) {
      return json({ error: "El artículo es demasiado largo para traducirlo de una vez." }, 413, cors)
    }

    const planoTraducido = await deepl(plano.map((i) => i.text), false)
    const htmlTraducido = await deepl(html.map((i) => i.text), true)
    plano.forEach((elemento, i) => elemento.set(planoTraducido[i]))
    html.forEach((elemento, i) => elemento.set(htmlTraducido[i]))

    const { error: errorGuardado } = await admin.from("article_translations").upsert(
      {
        article_id: articulo.id,
        lang: "en",
        title: resultado.title.slice(0, 400),
        excerpt: resultado.excerpt.slice(0, 1000),
        image_alt: resultado.image_alt.slice(0, 400),
        content: contenido,
        source_hash: huella,
        source_updated_at: articulo.updated_at,
        auto: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "article_id,lang" }
    )
    if (errorGuardado) throw errorGuardado

    return json({ ok: true, status: "translated", characters: total }, 200, cors)
  } catch (e) {
    if (e instanceof ErrorDeepL) {
      if (e.status === 456) {
        return json({ error: "Se ha agotado la cuota de traducción de DeepL de este mes." }, 429, cors)
      }
      if (e.status === 403) return json({ error: "La clave de DeepL no es válida." }, 502, cors)
    }
    console.error(e)
    return json({ error: "Ha ocurrido un error. Inténtalo de nuevo." }, 500, cors)
  }
})