import { estiloEncuadre, MAXIMO_ZOOM, type JugadorAlineacion } from "@/biblioteca/alineacion"
import { claseBoton } from "./estilos"

interface Propiedades {
  jugador: JugadorAlineacion
  etiqueta: string // por ejemplo «del jugador 3», para accesibilidad
  alCambiar: (cambios: Partial<JugadorAlineacion>) => void
}

export default function EncuadreCara({ jugador, etiqueta, alCambiar }: Propiedades) {
  const zoom = jugador.zoom ?? 1
  const fx = jugador.fx ?? 50
  const fy = jugador.fy ?? 25
  const ampliado = zoom > 1.001

  function actualizar(siguiente: { zoom?: number; fx?: number; fy?: number }) {
    const z = siguiente.zoom ?? zoom
    if (z <= 1.001) {
      alCambiar({ zoom: undefined, fx: undefined, fy: undefined })
    } else {
      alCambiar({ zoom: Math.round(z * 100) / 100, fx: siguiente.fx ?? fx, fy: siguiente.fy ?? fy })
    }
  }

  return (
    <details className="border-t border-border pt-2">
      <summary className="cursor-pointer text-xs font-bold">
        Ajustar el encuadre de la cara{ampliado ? " (modificado)" : ""}
      </summary>

      <div className="mt-3 flex flex-wrap items-start gap-4">
        <span className="relative block size-20 shrink-0 overflow-hidden rounded-full border border-border bg-[#0a2a52]">
          <img
            src={jugador.photo}
            alt=""
            className="size-full object-cover"
            style={{ objectPosition: "50% 18%", ...estiloEncuadre(jugador) }}
          />
        </span>

        <div className="grid min-w-56 flex-1 gap-3 sm:grid-cols-3">
          <label className="block text-xs font-bold">
            Zoom ({zoom.toFixed(2)}×)
            <input
              type="range"
              min={1}
              max={MAXIMO_ZOOM}
              step={0.05}
              value={zoom}
              aria-label={`Zoom ${etiqueta}`}
              onChange={(e) => actualizar({ zoom: Number(e.target.value) })}
              className="mt-1 w-full accent-azul"
            />
          </label>
          <label className="block text-xs font-bold">
            Izquierda ↔ derecha
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={fx}
              disabled={!ampliado}
              aria-label={`Mover a los lados ${etiqueta}`}
              onChange={(e) => actualizar({ fx: Number(e.target.value) })}
              className="mt-1 w-full accent-azul disabled:opacity-40"
            />
          </label>
          <label className="block text-xs font-bold">
            Arriba ↔ abajo
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={fy}
              disabled={!ampliado}
              aria-label={`Mover arriba y abajo ${etiqueta}`}
              onChange={(e) => actualizar({ fy: Number(e.target.value) })}
              className="mt-1 w-full accent-azul disabled:opacity-40"
            />
          </label>
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        Acerca la foto y mueve la vista hasta que la cara quede bien. Se ve en la vista previa de abajo
        y en la imagen que descargas.
      </p>
      <button
        type="button"
        disabled={!ampliado}
        onClick={() => alCambiar({ zoom: undefined, fx: undefined, fy: undefined })}
        className={`${claseBoton} mt-2`}
      >
        Quitar el ajuste
      </button>
    </details>
  )
}