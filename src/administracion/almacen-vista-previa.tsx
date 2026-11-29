import { analizarContenido } from "@/biblioteca/api"
import { esEleccionPlataforma, type EleccionPlataformaCredito } from "@/biblioteca/plataformas-credito"
import { urlExternoSeguro, urlSeguro } from "@/biblioteca/url"
import type { Articulo } from "@/tipos/articulo"
import { limpiar, esTextoVacio, type BloqueEditor } from "./bloques"

export const CLAVE_VISTA_PREVIA = "gp-article-preview"

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface EntradaVistaPrevia {
  id?: string // identificador del artículo, si ya está guardado
  slug: string
  title: string
  excerpt: string
  category: string
  author: string
  image: string
  imageAlt: string
  imageCredit: string
  imageCreditUrl: string
  imageCreditPlatform: EleccionPlataformaCredito
  focusX: number
  focusY: number
  blocks: BloqueEditor[]
}

// Guarda en este navegador lo que estás escribiendo, para enseñarlo en la pestaña de la vista previa
export function guardarVistaPrevia(entrada: EntradaVistaPrevia): boolean {
  const datos = {
    id: entrada.id ?? "",
    slug: entrada.slug,
    title: entrada.title,
    excerpt: entrada.excerpt,
    category: entrada.category,
    author: entrada.author,
    image: entrada.image,
    imageAlt: entrada.imageAlt,
    imageCredit: entrada.imageCredit,
    imageCreditUrl: entrada.imageCreditUrl,
    imageCreditPlatform: entrada.imageCreditPlatform,
    focusX: entrada.focusX,
    focusY: entrada.focusY,
    content: entrada.blocks.filter((b) => !esTextoVacio(b)).map(limpiar),
    savedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(CLAVE_VISTA_PREVIA, JSON.stringify(datos))
    return true
  } catch {
    return false
  }
}

function texto(v: unknown): string {
  return typeof v === "string" ? v : ""
}

function porcentaje(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50
}

// Se revisa todo al leerlo, igual que con los datos de la base de datos
export function leerVistaPrevia(): Articulo | null {
  try {
    const bruto = localStorage.getItem(CLAVE_VISTA_PREVIA)
    if (!bruto) return null

    const analizado: unknown = JSON.parse(bruto)
    if (typeof analizado !== "object" || analizado === null) return null
    const o = analizado as Record<string, unknown>

    const tiempo = Date.parse(texto(o.savedAt))
    const creadoEn = new Date(Number.isNaN(tiempo) ? Date.now() : tiempo).toISOString()
    const slug = SLUG.test(texto(o.slug)) ? texto(o.slug) : "preview"
    const id = UUID.test(texto(o.id)) ? texto(o.id) : "preview"

    return {
      id,
      slug,
      title: texto(o.title).trim() || "Sin título",
      excerpt: texto(o.excerpt),
      category: texto(o.category),
      author: texto(o.author).trim() || "Redacción",
      status: "published",
      featured: false,
      publishedAt: creadoEn,
      createdAt: creadoEn,
      image: urlSeguro(o.image),
      imageAlt: texto(o.imageAlt),
      imageCredit: texto(o.imageCredit) || null,
      imageCreditUrl: urlExternoSeguro(o.imageCreditUrl),
      imageCreditPlatform: esEleccionPlataforma(o.imageCreditPlatform) ? o.imageCreditPlatform : "auto",
      imageFocusX: porcentaje(o.focusX),
      imageFocusY: porcentaje(o.focusY),
      // La vista previa enseña el artículo, no el bloque destacado del inicio
      featureImage: null,
      featureFocusX: null,
      featureFocusY: null,
      content: analizarContenido(o.content),
    }
  } catch {
    return null
  }
}