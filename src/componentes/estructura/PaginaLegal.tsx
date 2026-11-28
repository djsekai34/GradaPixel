import type { ReactNode } from "react"
import { type Idioma } from "@/componentes/idioma/contexto-idioma"
import { sitio } from "@/biblioteca/sitio"

const MESES: Record<string, string> = {
  enero: "January",
  febrero: "February",
  marzo: "March",
  abril: "April",
  mayo: "May",
  junio: "June",
  julio: "July",
  agosto: "August",
  septiembre: "September",
  setiembre: "September",
  octubre: "October",
  noviembre: "November",
  diciembre: "December",
}

// «2026-10-26» se escribe como fecha en cada idioma. Un texto como «octubre de 2026» se traduce.
function formatearActualizacion(valor: string, idioma: Idioma): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim())
  if (iso) {
    const fecha = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])))
    return new Intl.DateTimeFormat(idioma === "en" ? "en-GB" : "es-ES", {
      dateStyle: "long",
      timeZone: "UTC",
    }).format(fecha)
  }

  if (idioma === "en") {
    let salida = valor
    for (const [es, en] of Object.entries(MESES)) {
      salida = salida.replace(new RegExp(`\\b${es}\\b`, "gi"), en)
    }
    return salida.replace(/\s+de\s+/gi, " ")
  }
  return valor
}

interface Propiedades {
  titulo: string
  children: ReactNode
  // En qué idioma está escrito el contenido de esta página («es» hasta que se traduzca)
  idiomaContenido?: Idioma
}

export default function PaginaLegal({ titulo, children, idiomaContenido = "es" }: Propiedades) {
  const ingles = idiomaContenido === "en"

  return (
    <main lang={idiomaContenido} className="mx-auto max-w-3xl px-4 py-10">
      <title>{`${titulo} | ${sitio.name}`}</title>
      <h1 className="font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
        {titulo}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {ingles ? "Last updated" : "Última actualización"}: {formatearActualizacion(sitio.updated, idiomaContenido)}
      </p>

      {ingles && (
        <p role="note" className="mt-4 border border-azul bg-azul/10 px-4 py-2 text-sm">
          This is a courtesy translation of the Spanish original. If there is any discrepancy, the
          Spanish version prevails.
        </p>
      )}

      <div className="legal-content mt-8">{children}</div>
    </main>
  )
}