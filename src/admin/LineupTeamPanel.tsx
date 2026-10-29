import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { LineupData } from "@/lib/lineup"
import { useRoster, useTeams } from "@/lib/lineup-queries"
import {
  deleteRosterPlayer,
  deleteTeam,
  saveRosterPlayer,
  saveTeam,
  storeErrorMessage,
} from "@/lib/lineup-store"
import PhotoField from "./PhotoField"
import { buttonClass, dangerButtonClass, inputClass, primaryButtonClass } from "./ui"
import ImproveRosterPhotos from "./ImproveRosterPhotos"

interface Props {
  value: LineupData
  onApply: (patch: Partial<LineupData>) => void
}

function Roster({ teamId, teamName }: { teamId: string; teamName: string }) {
  const queryClient = useQueryClient()
  const roster = useRoster(teamId)
  const [name, setName] = useState("")
  const [number, setNumber] = useState("")
  const [photo, setPhoto] = useState("")

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["lineup-roster", teamId] })
  }

  const add = useMutation({
    mutationFn: () => saveRosterPlayer(teamId, { name, number, photo }),
    onSuccess: () => {
      setName("")
      setNumber("")
      setPhoto("")
      refresh()
    },
  })
  const remove = useMutation({ mutationFn: (id: string) => deleteRosterPlayer(id), onSuccess: refresh })

  return (
    <details className="border border-border p-3">
      <summary className="cursor-pointer font-display text-lg font-bold italic uppercase">
        Plantilla de {teamName || "este equipo"}
        {roster.data ? ` (${roster.data.length})` : ""}
      </summary>

      <div className="mt-3 space-y-4">
        {roster.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {roster.isError && (
          <p role="alert" className="text-sm text-destructive">
            No se ha podido cargar la plantilla.
          </p>
        )}
        {roster.data && roster.data.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay jugadores guardados.</p>
        )}

        <ul className="space-y-1.5">
             {roster.data && roster.data.length > 0 && (
          <ImproveRosterPhotos teamId={teamId} players={roster.data} />
        )}
          {roster.data?.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border border-border p-2">
              {p.photo ? (
                <img src={p.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="size-9 shrink-0 rounded-full border border-dashed border-border" />
              )}
              <span className="w-8 shrink-0 text-right text-sm font-bold">{p.number || "–"}</span>
              <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`¿Quitar a ${p.name} de la plantilla?`)) remove.mutate(p.id)
                }}
                aria-label={`Quitar a ${p.name} de la plantilla`}
                className={dangerButtonClass}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>

        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-sm font-bold">Añadir un jugador</p>
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="Dorsal del jugador nuevo"
              inputMode="numeric"
              maxLength={2}
              value={number}
              placeholder="Nº"
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").slice(0, 2))}
              className={`${inputClass} w-16`}
            />
            <input
              aria-label="Nombre del jugador nuevo"
              value={name}
              maxLength={40}
              placeholder="Nombre"
              onChange={(e) => setName(e.target.value)}
              className={`${inputClass} min-w-40 flex-1`}
            />
          </div>
          <PhotoField
            label="Foto del jugador nuevo"
            value={photo}
            searchName={name}
            onChange={(url, hit) => {
              setPhoto(url)
              if (hit) {
                if (!name.trim()) setName(hit.name)
                if (!number) setNumber(hit.number.replace(/\D/g, "").slice(0, 2))
              }
            }}
          />
          <button
            type="button"
            disabled={add.isPending || name.trim() === ""}
            onClick={() => add.mutate()}
            className={primaryButtonClass}
          >
            {add.isPending ? "Guardando…" : "Añadir a la plantilla"}
          </button>
          {(add.isError || remove.isError) && (
            <p role="alert" className="text-sm text-destructive">
              {storeErrorMessage(add.error ?? remove.error)}
            </p>
          )}
        </div>
      </div>
    </details>
  )
}

export default function LineupTeamPanel({ value, onApply }: Props) {
  const queryClient = useQueryClient()
  const teams = useTeams()
  const [message, setMessage] = useState<string | null>(null)

  const selected = teams.data?.find((t) => t.id === value.teamId)

  const save = useMutation({
    mutationFn: () =>
      saveTeam(
        {
          name: value.team,
          primary: value.primary,
          crest: value.crest,
          coachName: value.coach,
          coachPhoto: value.coachPhoto,
        },
        value.teamId || null
      ),
    onSuccess: (id) => {
      onApply({ teamId: id })
      setMessage(selected ? "Equipo actualizado." : "Equipo guardado.")
      void queryClient.invalidateQueries({ queryKey: ["lineup-teams"] })
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteTeam(value.teamId),
    onSuccess: () => {
      onApply({ teamId: "" })
      setMessage("Equipo borrado, con su plantilla.")
      void queryClient.invalidateQueries({ queryKey: ["lineup-teams"] })
    },
  })

  return (
    <fieldset className="space-y-3 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">
        Equipo <span className="text-azul">guardado</span>
      </legend>
      <p className="text-sm text-muted-foreground">
        Guarda un equipo con su color, escudo, entrenador y plantilla, y no tendrás que escribirlo cada vez.
      </p>

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-56 flex-1">
          <label htmlFor="lineup-saved-team" className="mb-1 block text-sm font-bold">
            Elegir un equipo
          </label>
          <select
            id="lineup-saved-team"
            value={value.teamId}
            onChange={(e) => {
              setMessage(null)
              const team = teams.data?.find((t) => t.id === e.target.value)
              if (!team) {
                onApply({ teamId: "" })
                return
              }
              onApply({
                teamId: team.id,
                team: team.name,
                primary: team.primary,
                crest: team.crest,
                coach: team.coachName,
                coachPhoto: team.coachPhoto,
              })
            }}
            className={inputClass}
          >
            <option value="">— Ninguno —</option>
            {teams.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={save.isPending || value.team.trim() === ""}
          onClick={() => {
            setMessage(null)
            save.mutate()
          }}
          className={buttonClass}
        >
          {save.isPending ? "Guardando…" : selected ? "Actualizar este equipo" : "Guardar este equipo"}
        </button>

        {selected && (
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm(`¿Borrar el equipo «${selected.name}» y toda su plantilla? Las alineaciones ya hechas no cambian.`)) {
                remove.mutate()
              }
            }}
            className={dangerButtonClass}
          >
            Borrar equipo
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        El equipo guardado usa el nombre, el color, el escudo y el entrenador que tengas escritos abajo.
        Si cambias el nombre y pulsas «Actualizar», se renombra el equipo guardado.
      </p>

      {teams.isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar los equipos. ¿Has ejecutado el SQL de este paso?
        </p>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      {(save.isError || remove.isError) && (
        <p role="alert" className="text-sm text-destructive">
          {storeErrorMessage(save.error ?? remove.error)}
        </p>
      )}

      {value.teamId && <Roster teamId={value.teamId} teamName={selected?.name ?? value.team} />}
    </fieldset>
  )
}