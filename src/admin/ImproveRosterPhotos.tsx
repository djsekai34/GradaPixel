import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { optimizeStoredImage } from "@/lib/lineup-api"
import { saveRosterPlayer, type RosterPlayer } from "@/lib/lineup-store"
import { buttonClass } from "./ui"

export default function ImproveRosterPhotos({
  teamId,
  players,
}: {
  teamId: string
  players: RosterPlayer[]
}) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<{ running: boolean; done: number; total: number; improved: number; failed: number } | null>(null)

  const withPhoto = players.filter((p) => p.photo)

  async function run() {
    let improved = 0
    let failed = 0
    setState({ running: true, done: 0, total: withPhoto.length, improved, failed })

    for (let i = 0; i < withPhoto.length; i++) {
      const p = withPhoto[i]
      try {
        const next = await optimizeStoredImage(p.photo, "face")
        if (next) {
          await saveRosterPlayer(teamId, { name: p.name, number: p.number, photo: next })
          improved++
        }
      } catch {
        failed++
      }
      setState({ running: true, done: i + 1, total: withPhoto.length, improved, failed })
    }

    void queryClient.invalidateQueries({ queryKey: ["lineup-roster", teamId] })
    setState({ running: false, done: withPhoto.length, total: withPhoto.length, improved, failed })
  }

  if (withPhoto.length === 0) return null

  return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="text-xs text-muted-foreground">
        Si las fotos de la plantilla se ven pixeladas, puedes mejorarlas todas de una vez.
      </p>
      <button type="button" disabled={state?.running === true} onClick={() => void run()} className={buttonClass}>
        {state?.running
          ? `Mejorando ${state.done} de ${state.total}…`
          : `Mejorar las fotos de la plantilla (${withPhoto.length})`}
      </button>
      {state && !state.running && (
        <p role="status" className="text-sm">
          {state.improved > 0 ? `${state.improved} fotos mejoradas.` : "Todas las fotos ya estaban bien."}
          {state.failed > 0 ? ` No se han podido mejorar ${state.failed}.` : ""}
        </p>
      )}
    </div>
  )
}