import { createContext, useContext } from "react"

export type Lang = "es" | "en"

export interface LanguageContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error("useLanguage debe usarse dentro de LanguageProvider")
  return ctx
}