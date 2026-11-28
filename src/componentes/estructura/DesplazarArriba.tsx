import { useEffect } from "react"
import { useLocation } from "react-router-dom"

export default function DesplazarArriba() {
  const { pathname: rutaActual } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [rutaActual])

  return null
}