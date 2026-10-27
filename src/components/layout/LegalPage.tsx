import type { ReactNode } from "react"
import { type Lang } from "@/components/language/language-context"
import { site } from "@/lib/site"

const MONTHS: Record<string, string> = {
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
function formatUpdated(value: string, lang: Lang): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (iso) {
    const date = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])))
    return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", {
      dateStyle: "long",
      timeZone: "UTC",
    }).format(date)
  }

  if (lang === "en") {
    let out = value
    for (const [es, en] of Object.entries(MONTHS)) {
      out = out.replace(new RegExp(`\\b${es}\\b`, "gi"), en)
    }
    return out.replace(/\s+de\s+/gi, " ")
  }
  return value
}

interface Props {
  title: string
  children: ReactNode
  // En qué idioma está escrito el contenido de esta página («es» hasta que se traduzca)
  contentLang?: Lang
}

export default function LegalPage({ title, children, contentLang = "es" }: Props) {
  const english = contentLang === "en"

  return (
    <main lang={contentLang} className="mx-auto max-w-3xl px-4 py-10">
      <title>{`${title} | ${site.name}`}</title>
      <h1 className="font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
        {title}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {english ? "Last updated" : "Última actualización"}: {formatUpdated(site.updated, contentLang)}
      </p>

      {english && (
        <p role="note" className="mt-4 border border-azul bg-azul/10 px-4 py-2 text-sm">
          This is a courtesy translation of the Spanish original. If there is any discrepancy, the
          Spanish version prevails.
        </p>
      )}

      <div className="legal-content mt-8">{children}</div>
    </main>
  )
}