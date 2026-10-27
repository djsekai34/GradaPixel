import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { Search } from "lucide-react"
import { useT } from "@/components/language/useT"

// El buscador solo se descarga la primera vez que alguien lo abre
const SearchDialog = lazy(() => import("./SearchDialog"))

export default function SearchButton({ className = "" }: { className?: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const show = useCallback(() => {
    setLoaded(true)
    setOpen(true)
  }, [])

  // Atajos: Ctrl+K (⌘K en Mac) y la tecla «/»
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const typing =
        target !== null &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        show()
        return
      }
      if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        show()
      }
    }

    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [show])

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={t("search.open")}
        aria-haspopup="dialog"
        title={t("search.openTitle")}
        className={`inline-flex size-9 items-center justify-center text-foreground transition-colors hover:text-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul ${className}`}
      >
        <Search size={22} aria-hidden="true" />
      </button>

      {loaded && (
        <Suspense fallback={null}>
          <SearchDialog open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}