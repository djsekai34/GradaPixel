import { framingStyle, ZOOM_MAX, type LineupPlayer } from "@/lib/lineup"
import { buttonClass } from "./ui"

interface Props {
  player: LineupPlayer
  label: string // por ejemplo «del jugador 3», para accesibilidad
  onChange: (patch: Partial<LineupPlayer>) => void
}

export default function FaceFraming({ player, label, onChange }: Props) {
  const zoom = player.zoom ?? 1
  const fx = player.fx ?? 50
  const fy = player.fy ?? 25
  const zoomed = zoom > 1.001

  function update(next: { zoom?: number; fx?: number; fy?: number }) {
    const z = next.zoom ?? zoom
    if (z <= 1.001) {
      onChange({ zoom: undefined, fx: undefined, fy: undefined })
    } else {
      onChange({ zoom: Math.round(z * 100) / 100, fx: next.fx ?? fx, fy: next.fy ?? fy })
    }
  }

  return (
    <details className="border-t border-border pt-2">
      <summary className="cursor-pointer text-xs font-bold">
        Ajustar el encuadre de la cara{zoomed ? " (modificado)" : ""}
      </summary>

      <div className="mt-3 flex flex-wrap items-start gap-4">
        <span className="relative block size-20 shrink-0 overflow-hidden rounded-full border border-border bg-[#0a2a52]">
          <img
            src={player.photo}
            alt=""
            className="size-full object-cover"
            style={{ objectPosition: "50% 18%", ...framingStyle(player) }}
          />
        </span>

        <div className="grid min-w-56 flex-1 gap-3 sm:grid-cols-3">
          <label className="block text-xs font-bold">
            Zoom ({zoom.toFixed(2)}×)
            <input
              type="range"
              min={1}
              max={ZOOM_MAX}
              step={0.05}
              value={zoom}
              aria-label={`Zoom ${label}`}
              onChange={(e) => update({ zoom: Number(e.target.value) })}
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
              disabled={!zoomed}
              aria-label={`Mover a los lados ${label}`}
              onChange={(e) => update({ fx: Number(e.target.value) })}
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
              disabled={!zoomed}
              aria-label={`Mover arriba y abajo ${label}`}
              onChange={(e) => update({ fy: Number(e.target.value) })}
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
        disabled={!zoomed}
        onClick={() => onChange({ zoom: undefined, fx: undefined, fy: undefined })}
        className={`${buttonClass} mt-2`}
      >
        Quitar el ajuste
      </button>
    </details>
  )
}