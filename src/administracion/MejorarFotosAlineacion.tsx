import { useState } from "react"
import type { DatosAlineacion } from "@/biblioteca/alineacion"
import { optimizarImagenAlmacenada } from "@/biblioteca/api-alineacion"
import { claseBoton } from "./estilos"

type Objetivo =
  | { kind: "player"; index: number; url: string }
  | { kind: "coach"; url: string }
  | { kind: "crest"; url: string }

interface Informe {
  running: boolean
  done: number
  total: number
  improved: number
  failed: number
}

export default function MejorarFotosAlineacion({
  valor,
  alAplicar,
}: {
  valor: DatosAlineacion
  alAplicar: (cambios: Partial<DatosAlineacion>) => void
}) {
  const [informe, establecerInforme] = useState<Informe | null>(null)

  const objetivos: Objetivo[] = [
    ...valor.players.flatMap((p, indice): Objetivo[] =>
      p.photo ? [{ kind: "player", index: indice, url: p.photo }] : []
    ),
    ...(valor.coachPhoto ? [{ kind: "coach", url: valor.coachPhoto } as Objetivo] : []),
    ...(valor.crest ? [{ kind: "crest", url: valor.crest } as Objetivo] : []),
  ]

  async function ejecutar() {
    const jugadores = valor.players.map((p) => ({ ...p }))
    let fotoEntrenador = valor.coachPhoto
    let escudo = valor.crest
    let mejorado = 0
    let fallido = 0

    establecerInforme({ running: true, done: 0, total: objetivos.length, improved: mejorado, failed: fallido })

    for (let i = 0; i < objetivos.length; i++) {
      const t = objetivos[i]
      try {
        const siguiente = await optimizarImagenAlmacenada(t.url, t.kind === "crest" ? "crest" : "face")
        if (siguiente) {
          mejorado++
          if (t.kind === "player") {
            jugadores[t.index] = { ...jugadores[t.index], photo: siguiente, zoom: undefined, fx: undefined, fy: undefined }
          }          else if (t.kind === "coach") fotoEntrenador = siguiente
          else escudo = siguiente
        }
      } catch {
        fallido++
      }
      establecerInforme({ running: true, done: i + 1, total: objetivos.length, improved: mejorado, failed: fallido })
    }

    if (mejorado > 0) alAplicar({ players: jugadores, coachPhoto: fotoEntrenador, crest: escudo })
    establecerInforme({ running: false, done: objetivos.length, total: objetivos.length, improved: mejorado, failed: fallido })
  }

  return (
    <div className="space-y-2 border border-border p-3">
      <p className="text-sm font-bold">Fotos pixeladas</p>
      <p className="text-xs text-muted-foreground">
        Si las fotos de esta alineación se ven pixeladas, este botón las vuelve a guardar recortadas a
        la cara y con buena calidad. No hace falta volver a subirlas. No toques nada mientras trabaja.
      </p>

      <button
        type="button"
        disabled={objetivos.length === 0 || informe?.running === true}
        onClick={() => void ejecutar()}
        className={claseBoton}
      >
        {informe?.running
          ? `Mejorando ${informe.done} de ${informe.total}…`
          : `Mejorar la calidad de las fotos (${objetivos.length})`}
      </button>

      {informe && !informe.running && (
        <p role="status" className="text-sm">
          {informe.improved > 0
            ? `Listo: ${informe.improved} ${informe.improved === 1 ? "foto mejorada" : "fotos mejoradas"}.`
            : "Todas las fotos ya estaban bien."}
          {informe.failed > 0 ? ` No se han podido mejorar ${informe.failed}.` : ""}
          {informe.improved > 0 ? " Recuerda guardar la alineación o el artículo." : ""}
        </p>
      )}
    </div>
  )
}