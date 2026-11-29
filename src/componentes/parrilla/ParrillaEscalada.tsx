import { useEffect, useRef, useState, type Ref } from "react"
import { PARRILLA_W, altoParrilla, type DatosParrilla } from "@/biblioteca/parrilla"
import GraficoParrilla from "./GraficoParrilla"

// Enseña el diseño a tamaño completo (1080 px) reducido para que quepa en la pantalla
export default function ParrillaEscalada({
  parrilla,
  refGrafico,
}: {
  parrilla: DatosParrilla
  refGrafico?: Ref<HTMLDivElement>
}) {
  const refCaja = useRef<HTMLDivElement>(null)
  const [escala, establecerEscala] = useState(0.35)

  useEffect(() => {
    const el = refCaja.current
    if (!el) return
    const actualizar = () => establecerEscala(Math.min(1, el.clientWidth / PARRILLA_W))
    actualizar()
    const observador = new ResizeObserver(actualizar)
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const alto = altoParrilla(parrilla.format)

  return (
    <div ref={refCaja} className="w-full overflow-hidden" style={{ height: alto * escala }}>
      <div
        style={{
          width: PARRILLA_W,
          height: alto,
          transform: `scale(${escala})`,
          transformOrigin: "top left",
        }}
      >
        <GraficoParrilla parrilla={parrilla} refRaiz={refGrafico} />
      </div>
    </div>
  )
}