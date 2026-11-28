import { resumenAlineacion, type DatosAlineacion } from "@/biblioteca/alineacion"
import { useEsOscuro } from "@/biblioteca/usar-tema"
import AlineacionEscalada from "./AlineacionEscalada"

// Ancho máximo de la alineación cuando va sola dentro del artículo
const ANCHO = "max-w-xl"

interface Propiedades {
  alineacion: DatosAlineacion
  anchoCompleto?: boolean // ocupa todo el ancho que tenga (para cuando van dos, una al lado de la otra)
  idioma?: "es" | "en"
}

export default function BloqueAlineacion({ alineacion, anchoCompleto = false, idioma = "es" }: Propiedades) {
  const oscuro = useEsOscuro()
  const tematizado: DatosAlineacion = { ...alineacion, theme: oscuro ? "dark" : "light" }

  return (
    // La imagen se describe con texto para los lectores de pantalla
    <div
      role="img"
      aria-label={resumenAlineacion(alineacion, idioma)}
      className={`mx-auto w-full ${anchoCompleto ? "" : ANCHO}`}
    >
      <AlineacionEscalada alineacion={tematizado} idioma={idioma} />
    </div>
  )
}