import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { useLocation } from "react-router-dom"
import { LanguageContext, type Lang } from "./language-context"

const KEY = "gp-lang"

function readStored(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "es"
  } catch {
    return "es"
  }
}

export default function LanguageProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [stored, setStored] = useState<Lang>(readStored)

  // El panel de administración siempre se ve en español, aunque la web esté en inglés
  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/")
  const lang: Lang = stored === "en" && !inAdmin ? "en" : "es"

  const setLang = useCallback((next: Lang) => {
    setStored(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Sin almacenamiento, el idioma vale solo durante esta visita
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}