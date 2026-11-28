import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { useLocation } from "react-router-dom"
import { ContextoIdioma, type Idioma } from "./contexto-idioma"

const CLAVE = "gp-lang"

function leerAlmacenado(): Idioma {
  try {
    return localStorage.getItem(CLAVE) === "en" ? "en" : "es"
  } catch {
    return "es"
  }
}

export default function ProveedorIdioma({ children }: { children: ReactNode }) {
  const { pathname: rutaActual } = useLocation()
  const [almacenado, establecerAlmacenado] = useState<Idioma>(leerAlmacenado)

  // El panel de administración siempre se ve en español, aunque la web esté en inglés
  const enAdmin = rutaActual === "/admin" || rutaActual.startsWith("/admin/")
  const idioma: Idioma = almacenado === "en" && !enAdmin ? "en" : "es"

  const establecerIdioma = useCallback((siguiente: Idioma) => {
    establecerAlmacenado(siguiente)
    try {
      localStorage.setItem(CLAVE, siguiente)
    } catch {
      // Sin almacenamiento, el idioma vale solo durante esta visita
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = idioma
  }, [idioma])

  const valor = useMemo(() => ({ lang: idioma, setLang: establecerIdioma }), [idioma, establecerIdioma])
  return <ContextoIdioma.Provider value={valor}>{children}</ContextoIdioma.Provider>
}