import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { emptyLineup, isUuid, normalizeLineup, type LineupData } from "@/lib/lineup"
import { useSavedLineups } from "@/lib/lineup-queries"
import { deleteSavedLineup, storeErrorMessage } from "@/lib/lineup-store"
import LineupEditor from "./LineupEditor"
import { buttonClass, dangerButtonClass } from "./ui"

const KEY = "gp-lineup-draft"

interface Draft {
  lineup: LineupData
  sourceId: string | null
}

function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (typeof parsed === "object" && parsed !== null) {
        const o = parsed as Record<string, unknown>
        // Borradores antiguos: solo contenían la alineación
        const lineup = normalizeLineup("lineup" in o ? o.lineup : o)
        if (lineup) return { lineup, sourceId: isUuid(o.sourceId) ? o.sourceId : null }
      }
    }
  } catch {
    // Borrador ilegible: se empieza de cero
  }
  return { lineup: emptyLineup(), sourceId: null }
}

export default function LineupsAdmin() {
  const queryClient = useQueryClient()
  const saved = useSavedLineups()
  const [draft, setDraft] = useState<Draft>(loadDraft)

  // El borrador se guarda solo en este navegador
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(draft))
    } catch {
      // Sin almacenamiento, el borrador se pierde al recargar
    }
  }, [draft])

  const remove = useMutation({
    mutationFn: (id: string) => deleteSavedLineup(id),
    onSuccess: (_data, id) => {
      setDraft((d) => (d.sourceId === id ? { ...d, sourceId: null } : d))
      void queryClient.invalidateQueries({ queryKey: ["saved-lineups"] })
    },
  })

  return (
    <section aria-label="Alineaciones">
      <title>Alineaciones | Administración</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold italic uppercase">Alineaciones</h1>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("¿Empezar una alineación en blanco? Lo que tengas sin guardar se pierde.")) {
              setDraft({ lineup: emptyLineup(), sourceId: null })
            }
          }}
          className={buttonClass}
        >
          Nueva en blanco
        </button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Crea la alineación de cualquier equipo, guárdala y descárgala como imagen. Para ponerla dentro de
        un artículo, usa <strong>«+ Alineación»</strong> en el editor: te deja elegir entre las guardadas.
      </p>

      <div className="mt-6 border border-border p-4">
        <h2 className="font-display text-2xl font-bold italic uppercase">
          Mis alineaciones <span className="text-azul">guardadas</span>
        </h2>
        {saved.isPending && <p className="mt-2 text-sm text-muted-foreground">Cargando…</p>}
        {saved.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            No se han podido cargar. ¿Has ejecutado el SQL de las alineaciones?
          </p>
        )}
        {saved.data && saved.data.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Todavía no tienes ninguna. Rellena una abajo y pulsa «Guardar como nueva».
          </p>
        )}

        <ul className="mt-3 space-y-2">
          {saved.data?.map((s) => (
            <li
              key={s.id}
              className={`flex flex-wrap items-center gap-3 border p-3 ${
                draft.sourceId === s.id ? "border-azul" : "border-border"
              }`}
            >
              <div className="min-w-40 flex-1">
                <p className="font-display text-xl font-bold italic uppercase leading-tight">{s.name}</p>
                <p className="text-xs text-muted-foreground">
                  {s.lineup.team || "Sin equipo"} · {s.lineup.formation} · actualizada el{" "}
                  {format(new Date(s.updatedAt), "d MMM yyyy, HH:mm", { locale: es })}
                  {draft.sourceId === s.id ? " · la estás editando" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraft({ lineup: s.lineup, sourceId: s.id })}
                className={buttonClass}
              >
                Abrir
              </button>
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      `¿Borrar la alineación «${s.name}»? Los artículos que la usen no cambian, porque tienen su propia copia.`
                    )
                  ) {
                    remove.mutate(s.id)
                  }
                }}
                className={dangerButtonClass}
              >
                Borrar
              </button>
            </li>
          ))}
        </ul>
        {remove.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {storeErrorMessage(remove.error)}
          </p>
        )}
      </div>

      <div className="mt-6">
        <LineupEditor
          value={draft.lineup}
          sourceId={draft.sourceId}
          onChange={(lineup, sourceId) => setDraft({ lineup, sourceId })}
        />
      </div>
    </section>
  )
}