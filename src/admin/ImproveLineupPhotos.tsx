import { useState } from "react"
import type { LineupData } from "@/lib/lineup"
import { optimizeStoredImage } from "@/lib/lineup-api"
import { buttonClass } from "./ui"

type Target =
  | { kind: "player"; index: number; url: string }
  | { kind: "coach"; url: string }
  | { kind: "crest"; url: string }

interface Report {
  running: boolean
  done: number
  total: number
  improved: number
  failed: number
}

export default function ImproveLineupPhotos({
  value,
  onApply,
}: {
  value: LineupData
  onApply: (patch: Partial<LineupData>) => void
}) {
  const [report, setReport] = useState<Report | null>(null)

  const targets: Target[] = [
    ...value.players.flatMap((p, index): Target[] =>
      p.photo ? [{ kind: "player", index, url: p.photo }] : []
    ),
    ...(value.coachPhoto ? [{ kind: "coach", url: value.coachPhoto } as Target] : []),
    ...(value.crest ? [{ kind: "crest", url: value.crest } as Target] : []),
  ]

  async function run() {
    const players = value.players.map((p) => ({ ...p }))
    let coachPhoto = value.coachPhoto
    let crest = value.crest
    let improved = 0
    let failed = 0

    setReport({ running: true, done: 0, total: targets.length, improved, failed })

    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]
      try {
        const next = await optimizeStoredImage(t.url, t.kind === "crest" ? "crest" : "face")
        if (next) {
          improved++
          if (t.kind === "player") {
            players[t.index] = { ...players[t.index], photo: next, zoom: undefined, fx: undefined, fy: undefined }
          }          else if (t.kind === "coach") coachPhoto = next
          else crest = next
        }
      } catch {
        failed++
      }
      setReport({ running: true, done: i + 1, total: targets.length, improved, failed })
    }

    if (improved > 0) onApply({ players, coachPhoto, crest })
    setReport({ running: false, done: targets.length, total: targets.length, improved, failed })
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
        disabled={targets.length === 0 || report?.running === true}
        onClick={() => void run()}
        className={buttonClass}
      >
        {report?.running
          ? `Mejorando ${report.done} de ${report.total}…`
          : `Mejorar la calidad de las fotos (${targets.length})`}
      </button>

      {report && !report.running && (
        <p role="status" className="text-sm">
          {report.improved > 0
            ? `Listo: ${report.improved} ${report.improved === 1 ? "foto mejorada" : "fotos mejoradas"}.`
            : "Todas las fotos ya estaban bien."}
          {report.failed > 0 ? ` No se han podido mejorar ${report.failed}.` : ""}
          {report.improved > 0 ? " Recuerda guardar la alineación o el artículo." : ""}
        </p>
      )}
    </div>
  )
}