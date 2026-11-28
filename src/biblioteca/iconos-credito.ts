import { supabase } from "@/biblioteca/supabase"

export interface IconoCredito {
  slug: string
  label: string
  dataUrl: string
}

// Los iconos propios se guardan como imagen PNG pequeña dentro de la propia base de datos
const URL_DATOS = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/
const MAXIMO_URL_DATOS = 60_000

export function urlDatosIconoSeguro(valor: unknown): string | null {
  return typeof valor === "string" && valor.length <= MAXIMO_URL_DATOS && URL_DATOS.test(valor) ? valor : null
}

function db() {
  if (!supabase) throw new Error("Supabase no está configurado (revisa .env.local)")
  return supabase
}

interface FilaIcono {
  slug: string
  label: string
  data_url: string
}

export async function obtenerIconosCredito(): Promise<IconoCredito[]> {
  const { data: datos, error } = await db().from("credit_icons").select("slug,label,data_url").order("label")
  if (error) throw error

  const lista = Array.isArray(datos) ? (datos as FilaIcono[]) : []
  return lista.flatMap((r) => {
    const urlDatos = urlDatosIconoSeguro(r.data_url)
    return urlDatos ? [{ slug: r.slug, label: r.label, dataUrl: urlDatos }] : []
  })
}

export async function crearIconoCredito(entrada: IconoCredito): Promise<void> {
  const { error } = await db()
    .from("credit_icons")
    .insert({ slug: entrada.slug, label: entrada.label, data_url: entrada.dataUrl })
  if (error) throw error
}

export async function borrarIconoCredito(slug: string): Promise<void> {
  const { error } = await db().from("credit_icons").delete().eq("slug", slug)
  if (error) throw error
}

export function mensajeErrorIcono(e: unknown): string {
  if (typeof e === "object" && e !== null) {
    const fallo = e as { code?: string; message?: string }
    if (fallo.code === "23505") return "Ya tienes un icono con ese nombre. Cambia el nombre."
    if (fallo.message) return fallo.message
  }
  return "Ha ocurrido un error. Inténtalo de nuevo."
}

function cargarImagen(origen: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const img = new Image()
    img.onload = () => resolver(img)
    img.onerror = () => rechazar(new Error("No se ha podido leer la imagen."))
    img.src = origen
  })
}

const TAMANOS = [128, 96, 64]

// Convierte el archivo en un PNG pequeño. Solo importa su forma: se pinta con el color del texto.
// Al pasar siempre por un PNG, nunca se guarda ni se muestra código de un SVG.
export async function archivoAUrlDatosIcono(archivo: File): Promise<string> {
  if (!["image/png", "image/webp", "image/svg+xml"].includes(archivo.type)) {
    throw new Error("Usa un archivo PNG, WebP o SVG con el fondo transparente.")
  }
  if (archivo.size > 1_000_000) throw new Error("El archivo pesa demasiado (máximo 1 MB).")

  const urlObjeto = URL.createObjectURL(archivo)
  try {
    const img = await cargarImagen(urlObjeto)
    const w = img.naturalWidth || 128
    const h = img.naturalHeight || 128
    const esSvg = archivo.type === "image/svg+xml"

    for (const tamano of TAMANOS) {
      const escala = esSvg ? tamano / Math.max(w, h) : Math.min(1, tamano / Math.max(w, h))
      const cw = Math.max(1, Math.round(w * escala))
      const ch = Math.max(1, Math.round(h * escala))

      const lienzo = document.createElement("canvas")
      lienzo.width = cw
      lienzo.height = ch
      const ctx = lienzo.getContext("2d", { willReadFrequently: true })
      if (!ctx) throw new Error("Tu navegador no puede procesar la imagen.")
      ctx.drawImage(img, 0, 0, cw, ch)

      const pixeles = ctx.getImageData(0, 0, cw, ch).data
      let tieneTransparencia = false
      let tieneContenido = false
      for (let i = 3; i < pixeles.length; i += 4) {
        if (pixeles[i] < 250) tieneTransparencia = true
        if (pixeles[i] > 10) tieneContenido = true
        if (tieneTransparencia && tieneContenido) break
      }
      if (!tieneContenido) throw new Error("La imagen está vacía.")
      if (!tieneTransparencia) {
        throw new Error(
          "La imagen no tiene el fondo transparente: el icono se vería como un cuadrado. Usa una con el fondo transparente."
        )
      }

      const seguro = urlDatosIconoSeguro(lienzo.toDataURL("image/png"))
      if (seguro) return seguro
    }
    throw new Error("El icono es demasiado complejo. Prueba con una imagen más sencilla.")
  } finally {
    URL.revokeObjectURL(urlObjeto)
  }
}