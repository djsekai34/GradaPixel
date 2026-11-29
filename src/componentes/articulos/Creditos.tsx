import { informacionPlataforma, resolverPlataforma, type EleccionPlataformaCredito } from "@/biblioteca/plataformas-credito"
import { urlExternoSeguro } from "@/biblioteca/url"


interface Propiedades {
  texto?: string | null
  url?: string | null
  plataforma?: EleccionPlataformaCredito | null
  etiqueta?: string
}

export default function Credito({ texto, url, plataforma = "auto", etiqueta = "Foto:" }: Propiedades) {
  const nombre = texto?.trim() ?? ""
  const href = urlExternoSeguro(url)
  if (!nombre && !href) return null

  const resuelto = resolverPlataforma(plataforma ?? "auto", href)
  const informacion = resuelto ? informacionPlataforma[resuelto] : null
  const nombreMostrado = nombre || (href ? new URL(href).hostname.replace(/^www\./, "") : "")

  // Si el crédito ya empieza por «Foto:», no se repite
  const mostrarEtiqueta = etiqueta !== "" && !/^(foto|imagen|fuente)\s*:/i.test(nombreMostrado)

  const contenido = (
    <>
      {informacion && <informacion.Icon className={`size-4 shrink-0 ${informacion.color}`} aria-hidden="true" />}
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
            {informacion ? ` en ${informacion.label}` : ""} (se abre en una pestaña nueva)
          </span>
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5">{contenido}</span>
      )}
    </span>
  )
}