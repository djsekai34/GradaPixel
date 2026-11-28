// Añade las etiquetas de previsualización (Open Graph y Twitter) al HTML de cada artículo.
// Los programas de X, WhatsApp o Facebook no ejecutan JavaScript: necesitan verlas en el HTML.

const NOMBRE_SITIO = "Grada Pixel"
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

function escaparHtml(valor) {
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function acortar(texto, maximo) {
  const t = String(texto ?? "").replace(/\s+/g, " ").trim()
  return t.length > maximo ? t.slice(0, maximo - 1).trimEnd() + "…" : t
}

function urlHttps(valor) {
  try {
    const u = new URL(String(valor))
    return u.protocol === "https:" ? u.href : null
  } catch {
    return null
  }
}

async function obtenerArticulo(slug) {
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  if (!base || !key) return null

  // Con la clave pública, las reglas de la base de datos solo devuelven artículos publicados
  const url =
    `${base}/rest/v1/articles` +
    `?select=title,excerpt,image_url,image_alt,published_at` +
    `&slug=eq.${encodeURIComponent(slug)}&status=eq.published&limit=1`

  const resp = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!resp.ok) return null
  const filas = await resp.json()
  return Array.isArray(filas) && filas.length > 0 ? filas[0] : null
}

function construirEtiquetas({ title: titulo, description: descripcion, url, image: imagen, imageAlt: altImagen, published: publicado }) {
  const t = escaparHtml(titulo)
  const d = escaparHtml(descripcion)
  const u = escaparHtml(url)
  const i = escaparHtml(imagen)
  const a = escaparHtml(altImagen)

  const lineas = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}">`,
    `<link rel="canonical" href="${u}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="${escaparHtml(NOMBRE_SITIO)}">`,
    `<meta property="og:locale" content="es_ES">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${u}">`,
    `<meta property="og:image" content="${i}">`,
    `<meta property="og:image:alt" content="${a}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${i}">`,
    `<meta name="twitter:image:alt" content="${a}">`,
  ]

  if (publicado) {
    lineas.push(`<meta property="article:published_time" content="${escaparHtml(publicado)}">`)
  }
  return lineas.join("\n    ")
}

// Quita las etiquetas por defecto del index.html y pone las del artículo
function inyectar(html, etiquetasMeta) {
  const limpiado = html
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\s+(?:property|name)=["'](?:og:[^"']*|twitter:[^"']*|description)["'][^>]*>\s*/gi, "")
    .replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, "")

  return limpiado.replace(/<\/head>/i, () => `    ${etiquetasMeta}\n  </head>`)
}

export default async function manejador(peticion, resp) {
  const bruto = Array.isArray(peticion.query?.slug) ? peticion.query.slug[0] : peticion.query?.slug
  const slug = typeof bruto === "string" ? bruto : ""
  const posicionesOriginales = `https://${peticion.headers.host}`

  let html
  try {
    const pagina = await fetch(`${posicionesOriginales}/index.html`)
    if (!pagina.ok) throw new Error(`index.html ${pagina.status}`)
    html = await pagina.text()
  } catch (e) {
    console.error("No se pudo cargar index.html", e)
    resp.status(500).send("No se ha podido cargar la página.")
    return
  }

  let articulo = null
  if (SLUG.test(slug)) {
    try {
      articulo = await obtenerArticulo(slug)
    } catch (e) {
      console.error("No se pudo leer el artículo", e)
    }
  }

  let salida = html
  if (articulo) {
    const titulo = `${acortar(articulo.title, 90)} | ${NOMBRE_SITIO}`
    const descripcion = acortar(articulo.excerpt, 200) || `Lee este artículo en ${NOMBRE_SITIO}.`
    const imagen = urlHttps(articulo.image_url) || `${posicionesOriginales}/og-default.png`
    const altImagen = acortar(articulo.image_alt, 200) || articulo.title

    let publicado = null
    const fecha = new Date(articulo.published_at)
    if (!Number.isNaN(fecha.getTime())) publicado = fecha.toISOString()

    salida = inyectar(
      html,
      construirEtiquetas({
        title: titulo,
        description: descripcion,
        url: `${posicionesOriginales}/articulo/${slug}`,
        image: imagen,
        imageAlt: altImagen,
        published: publicado,
      })
    )
  }

  resp.setHeader("Content-Type", "text/html; charset=utf-8")
  // Los programas de las redes y Vercel guardan la respuesta unos minutos: la web no se satura
  resp.setHeader(
    "Cache-Control",
    articulo ? "public, s-maxage=300, stale-while-revalidate=3600" : "public, s-maxage=60"
  )
  resp.status(200).send(salida)
}