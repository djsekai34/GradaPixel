import { Languages } from "lucide-react"
import { useIdioma } from "./contexto-idioma"

export default function AlternanciaIdioma({ className = "" }: { className?: string }) {
  const { lang: idioma, setLang: establecerIdioma } = useIdioma()
  const espanol = idioma === "es"

  return (
    <button
      type="button"
      onClick={() => establecerIdioma(espanol ? "en" : "es")}
      aria-label={espanol ? "Read the articles in English" : "Leer los artículos en español"}
      title={espanol ? "Read in English" : "Leer en español"}
      className={`inline-flex h-9 items-center gap-1.5 px-1.5 text-foreground transition-colors hover:text-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul ${className}`}
    >
      <Languages size={20} aria-hidden="true" />
      <span aria-hidden="true" className="font-display text-base font-bold italic tracking-wide">
        <span className={espanol ? "text-azul" : "opacity-50"}>ES</span>
        <span className="opacity-40"> | </span>
        <span className={espanol ? "opacity-50" : "text-azul"}>EN</span>
      </span>
    </button>
  )
}