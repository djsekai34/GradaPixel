import { Languages } from "lucide-react"
import { useLanguage } from "./language-context"

export default function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLanguage()
  const spanish = lang === "es"

  return (
    <button
      type="button"
      onClick={() => setLang(spanish ? "en" : "es")}
      aria-label={spanish ? "Read the articles in English" : "Leer los artículos en español"}
      title={spanish ? "Read in English" : "Leer en español"}
      className={`inline-flex h-9 items-center gap-1.5 px-1.5 text-foreground transition-colors hover:text-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul ${className}`}
    >
      <Languages size={20} aria-hidden="true" />
      <span aria-hidden="true" className="font-display text-base font-bold italic tracking-wide">
        <span className={spanish ? "text-azul" : "opacity-50"}>ES</span>
        <span className="opacity-40"> | </span>
        <span className={spanish ? "opacity-50" : "text-azul"}>EN</span>
      </span>
    </button>
  )
}