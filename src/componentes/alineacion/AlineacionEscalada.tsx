import { useEffect, useRef, useState, type Ref } from "react"
import { LIENZO_W, altoLienzo, type DatosAlineacion } from "@/biblioteca/alineacion"
import GraficoAlineacion from "./GraficoAlineacion"

export default function AlineacionEscalada({
  alineacion,
  refGrafico,
  idioma = "es",
}: {
  alineacion: DatosAlineacion
  refGrafico?: Ref<HTMLDivElement>
  idioma?: "es" | "en"
}) {
  const refCaja = useRef<HTMLDivElement>(null)
  const [escala, establecerEscala] = useState(0.35)

  useEffect(() => {
    const el = refCaja.current
    if (!el) return
    const actualizar = () => establecerEscala(Math.min(1, el.clientWidth / LIENZO_W))
    actualizar()
    const observador = new ResizeObserver(actualizar)
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const alto = altoLienzo(alineacion.format)

  return (
    <div ref={refCaja} className="w-full overflow-hidden" style={{ height: alto * escala }}>
      <div
        style={{
          width: LIENZO_W,
          height: alto,
          transform: `scale(${escala})`,
          transformOrigin: "top left",
        }}
      >
        <GraficoAlineacion alineacion={alineacion} refRaiz={refGrafico} idioma={idioma} />
      </div>
    </div>
  )
}