import type { ReactNode } from "react"
import { informacionPlataforma, resolverPlataforma, type EleccionPlataformaCredito } from "@/biblioteca/plataformas-credito"
import { useIconosCredito } from "@/biblioteca/consultas"
import { urlExternoSeguro } from "@/biblioteca/url"
import MascaraIcono from "./MascaraIcono"



interface Propiedades {
  texto?: string | null
  url?: string | null
  plataforma?: EleccionPlataformaCredito | null
  etiqueta?: string
}

export default function Credito({ texto, url, plataforma = "auto", etiqueta = "Foto:" }: Propiedades) {
  const eleccion = plataforma ?? "auto"
  const esPropio = eleccion.startsWith("custom:")
  const idPropio = esPropio ? eleccion.slice("custom:".length) : null
  const iconos = useIconosCredito(esPropio)
  console.log("[Credit]", {
    choice: eleccion,
    texto: texto,
    enlace: url,
    estado: iconos.status,
    encontrado: Boolean(idPropio && iconos.data?.some((i) => i.slug === idPropio)),
  })
  const nombre = texto?.trim() ?? ""
  const href = urlExternoSeguro(url)
  if (!nombre && !href) return null

  const propio = idPropio ? iconos.data?.find((i) => i.slug === idPropio) : undefined
  const resuelto = esPropio ? null : resolverPlataforma(eleccion, href)
  const informacion = resuelto ? informacionPlataforma[resuelto] : null
  const IconoAlternativa = informacionPlataforma.web.Icon
  const etiquetaIcono = propio?.label ?? informacion?.label ?? (esPropio ? "Web" : undefined)
  const nombreMostrado = nombre || (href ? new URL(href).hostname.replace(/^www\./, "") : "")

  // Si el crédito ya empieza por «Foto:», no se repite
  const mostrarEtiqueta = etiqueta !== "" && !/^(foto|imagen|fuente)\s*:/i.test(nombreMostrado)

  // Con un icono propio siempre hay hueco: el icono, un espacio mientras carga,
  // o el icono genérico de web si no se encuentra
  let nodoIcono: ReactNode = null
  if (propio) {
    nodoIcono = <MascaraIcono urlDatos={propio.dataUrl} className="size-4 text-foreground" />
  } else if (esPropio) {
    nodoIcono = iconos.isPending ? (
      <span aria-hidden="true" className="inline-block size-4 shrink-0" />
    ) : (
      <IconoAlternativa className="size-4 shrink-0 text-foreground" aria-hidden="true" />
    )
  } else if (informacion) {
    nodoIcono = <informacion.Icon className={`size-4 shrink-0 ${informacion.color}`} aria-hidden="true" />
  }

  const contenido = (
    <>
      {nodoIcono}
      <span>{nombreMostrado}</span>
    </>
  )

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      {mostrarEtiqueta && <span>{etiqueta}</span>}
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 underline underline-offset-2 hover:text-azul"
        >
          {contenido}
          <span className="sr-only">
            {etiquetaIcono ? ` en ${etiquetaIcono}` : ""} (se abre en una pestaña nueva)
          </span>
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5">{contenido}</span>
      )}
    </span>
  )
  
}