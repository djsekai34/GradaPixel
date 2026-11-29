import { useRef, type PointerEvent } from "react"
import Portada from "@/componentes/articulos/Portada"
import { urlSeguro } from "@/biblioteca/url"
import { claseBoton } from "./estilos"

interface Propiedades {
  origen: string
  focoX: number
  focoY: number
  alCambiar: (x: number, y: number) => void
}

const limitar = (n: number) => Math.min(100, Math.max(0, Math.round(n)))

export default function SelectorPortada({ origen, focoX, focoY, alCambiar }: Propiedades) {
  const ref = useRef<HTMLDivElement>(null)
  const url = urlSeguro(origen)
  if (!url) return null

  function establecerDesdePuntero(e: PointerEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    alCambiar(
      limitar(((e.clientX - rect.left) / rect.width) * 100),
      limitar(((e.clientY - rect.top) / rect.height) * 100)
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-bold">Qué parte se ve</p>
        <p className="mb-2 text-xs text-muted-foreground">
          Pulsa o arrastra sobre la imagen para marcar el punto importante. Esa parte será la que
          se vea cuando la portada se recorte.
        </p>
        <div
          ref={ref}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            establecerDesdePuntero(e)
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) establecerDesdePuntero(e)
          }}
          className="relative inline-block max-w-full cursor-crosshair touch-none select-none"
        >
          <img src={url} alt="" draggable={false} className="block h-auto max-h-80 w-auto max-w-full" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-azul/60 shadow"
            style={{ left: `${focoX}%`, top: `${focoY}%` }}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="focus-x" className="mb-1 block text-sm font-bold">
            Horizontal ({focoX}%)
          </label>
          <input
            id="focus-x"
            type="range"
            min={0}
            max={100}
            value={focoX}
            onChange={(e) => alCambiar(Number(e.target.value), focoY)}
            className="w-full accent-azul"
          />
        </div>
        <div>
          <label htmlFor="focus-y" className="mb-1 block text-sm font-bold">
            Vertical ({focoY}%)
          </label>
          <input
            id="focus-y"
            type="range"
            min={0}
            max={100}
            value={focoY}
            onChange={(e) => alCambiar(focoX, Number(e.target.value))}
            className="w-full accent-azul"
          />
        </div>
      </div>

      <button type="button" onClick={() => alCambiar(50, 50)} className={claseBoton}>
        Centrar
      </button>

      <div className="flex flex-wrap items-start gap-4">
        <div className="w-48">
          <p className="mb-1 text-xs font-bold">Así se verá en las tarjetas</p>
          <Portada origen={url} alt="" focoX={focoX} focoY={focoY} variante="card" />
        </div>
        <div className="w-72 max-w-full">
          <p className="mb-1 text-xs font-bold">Así se verá en el artículo</p>
          <Portada origen={url} alt="" focoX={focoX} focoY={focoY} variante="hero" />
        </div>
      </div>
    </div>
  )
}