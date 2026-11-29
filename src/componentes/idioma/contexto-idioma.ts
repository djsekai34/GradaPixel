import { createContext, useContext } from "react"

export type Idioma = "es" | "en"

export interface ValorContextoIdioma {
  lang: Idioma
  setLang: (idioma: Idioma) => void
}

export const ContextoIdioma = createContext<ValorContextoIdioma | null>(null)

export function useIdioma(): ValorContextoIdioma {
  const ctx = useContext(ContextoIdioma)
  if (!ctx) throw new Error("useLanguage debe usarse dentro de LanguageProvider")
  return ctx
}