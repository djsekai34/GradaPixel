import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { Search } from "lucide-react"
import { useT } from "@/componentes/idioma/useT"

// El buscador solo se descarga la primera vez que alguien lo abre
const DialogoBusqueda = lazy(() => import("./DialogoBusqueda"))

export default function BotonBusqueda({ className = "" }: { className?: string }) {
  const t = useT()
  const [abierto, establecerAbierto] = useState(false)
  const [cargado, establecerCargado] = useState(false)

  const mostrar = useCallback(() => {
    establecerCargado(true)
    establecerAbierto(true)
  }, [])

  // Atajos: Ctrl+K (⌘K en Mac) y la tecla «/»
  useEffect(() => {
    function alTecla(e: KeyboardEvent) {
      const objetivo = e.target as HTMLElement | null
      const escribiendo =
        objetivo !== null &&
        (objetivo.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(objetivo.tagName))

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        mostrar()
        return
      }
      if (e.key === "/" && !escribiendo && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        mostrar()
      }
    }

    window.addEventListener("keydown", alTecla)
    return () => window.removeEventListener("keydown", alTecla)
  }, [mostrar])

  return (
    <>
      <button
        type="button"
        onClick={mostrar}
        aria-label={t("search.open")}
        aria-haspopup="dialog"
        title={t("search.openTitle")}
        className={`inline-flex size-9 items-center justify-center text-foreground transition-colors hover:text-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul ${className}`}
      >
        <Search size={22} aria-hidden="true" />
      </button>

      {cargado && (
        <Suspense fallback={null}>
<DialogoBusqueda abierto={abierto} alCerrar={() => establecerAbierto(false)} />        </Suspense>
      )}
    </>
  )
}