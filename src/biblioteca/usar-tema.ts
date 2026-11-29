import { useEffect, useState } from "react"

// Si la web está ahora en modo oscuro; se actualiza sola al cambiar con el botón de la cabecera
export function useEsOscuro(): boolean {
  const [oscuro, establecerOscuro] = useState(() => document.documentElement.classList.contains("dark"))

  useEffect(() => {
    const el = document.documentElement
    const observador = new MutationObserver(() => establecerOscuro(el.classList.contains("dark")))
    observador.observe(el, { attributes: true, attributeFilter: ["class"] })
    return () => observador.disconnect()
  }, [])

  return oscuro
}