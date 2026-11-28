import { Outlet } from "react-router-dom"
import Cabecera from "./Cabecera"
import PieDePagina from "./PieDePagina"
import DesplazarArriba from "./DesplazarArriba"
import AvisoCookie from "@/componentes/consentimiento/AvisoCookies"
import VentanaEmergenteBoletin from "@/componentes/boletin/VentanaEmergenteBoletin"
import WidgetAccesibilidad from "@/componentes/accesibilidad/WidgetAccesibilidad"

export default function Estructura() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <DesplazarArriba />
      <Cabecera />
      <Outlet />
      <PieDePagina />
      <AvisoCookie />
      <VentanaEmergenteBoletin />
      <WidgetAccesibilidad />
    </div>
  )
}
