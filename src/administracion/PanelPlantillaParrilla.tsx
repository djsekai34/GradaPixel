import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { COLOR_PREDETERMINADO } from "@/biblioteca/parrilla"
import { usePilotos } from "@/biblioteca/consultas-parrilla"
import {
  borrarPiloto,
  mensajeErrorParrilla,
  guardarPiloto,
  ordenarPilotos,
  type PilotoPlantilla,
} from "@/biblioteca/almacen-parrilla"
import CampoFoto from "./CampoFoto"
import { claseBoton, claseBotonPeligro, claseEntrada, claseBotonPrincipal } from "./estilos"

interface Formulario {
  name: string
  number: string
  team: string
  color: string
  photo: string
}

const VACIO: Formulario = { name: "", number: "", team: "", color: COLOR_PREDETERMINADO, photo: "" }

export default function PanelPlantillaParrilla() {
  const clienteConsulta = useQueryClient()
  const plantilla = usePilotos()
  const [idEditando, establecerIdEditando] = useState<string | null>(null)
  const [formulario, establecerFormulario] = useState<Formulario>(VACIO)

  const lista = ordenarPilotos(plantilla.data ?? [])
  const equipos = Array.from(new Set(lista.map((d) => d.team).filter(Boolean)))

  function refrescar() {
    void clienteConsulta.invalidateQueries({ queryKey: ["f1-drivers"] })
  }

  const guardar = useMutation({
    mutationFn: () => guardarPiloto(formulario, idEditando),
    onSuccess: () => {
      establecerFormulario(VACIO)
      establecerIdEditando(null)
      refrescar()
    },
  })
  const quitar = useMutation({ mutationFn: (id: string) => borrarPiloto(id), onSuccess: refrescar })

  // Al escribir un equipo que ya existe, se pone su color
  function cambiarEquipo(equipo: string) {
    const conocido = lista.find((d) => d.team.toLowerCase() === equipo.trim().toLowerCase())
    establecerFormulario((f) => ({ ...f, team: equipo, ...(conocido ? { color: conocido.color } : {}) }))
  }

  function editar(d: PilotoPlantilla) {
    establecerIdEditando(d.id)
    establecerFormulario({ name: d.name, number: d.number, team: d.team, color: d.color, photo: d.photo })
  }

  return (
    <details className="border border-border p-3">
      <summary className="cursor-pointer font-display text-lg font-bold italic uppercase">
        Plantilla de pilotos{plantilla.data ? ` (${plantilla.data.length})` : ""}
      </summary>

      <div className="mt-3 space-y-4">
        <p className="text-xs text-muted-foreground">
          Guarda cada piloto una vez, con su equipo, su color y su foto. Después, en cada parrilla, solo
          eliges el orden.
        </p>

        {plantilla.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {plantilla.isError && (
          <p role="alert" className="text-sm text-destructive">
            No se ha podido cargar la plantilla. ¿Has ejecutado el SQL de las parrillas?
          </p>
        )}
        {plantilla.data && plantilla.data.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay pilotos guardados.</p>
        )}

        <ul className="space-y-1.5">
          {lista.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 border border-border p-2">
              {d.photo ? (
                <img src={d.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="size-9 shrink-0 rounded-full border border-dashed border-border" />
              )}
              <span className="w-8 shrink-0 text-right text-sm font-bold">{d.number || "–"}</span>
              <span className="min-w-32 flex-1 truncate text-sm">{d.name}</span>
              <span className="flex min-w-28 items-center gap-2 text-xs text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="inline-block size-3 shrink-0 -skew-x-12"
                  style={{ background: d.color }}
                />
                {d.team || "Sin equipo"}
              </span>
              <button type="button" onClick={() => editar(d)} className={claseBoton}>
                Editar
              </button>
              <button
                type="button"
                disabled={quitar.isPending}
                onClick={() => {
                  if (window.confirm(`¿Quitar a ${d.name} de la plantilla?`)) quitar.mutate(d.id)
                }}
                aria-label={`Quitar a ${d.name} de la plantilla`}
                className={claseBotonPeligro}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>

        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-sm font-bold">{idEditando ? "Editar piloto" : "Añadir un piloto"}</p>
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="Número del piloto"
              inputMode="numeric"
              maxLength={2}
              value={formulario.number}
              placeholder="Nº"
              onChange={(e) => establecerFormulario((f) => ({ ...f, number: e.target.value.replace(/\D/g, "").slice(0, 2) }))}
              className={`${claseEntrada} w-16`}
            />
            <input
              aria-label="Nombre del piloto"
              value={formulario.name}
              maxLength={40}
              placeholder="Nombre (por ejemplo, Max Verstappen)"
              onChange={(e) => establecerFormulario((f) => ({ ...f, name: e.target.value }))}
              className={`${claseEntrada} min-w-48 flex-1`}
            />
            <input
              aria-label="Equipo del piloto"
              list="grid-roster-teams"
              value={formulario.team}
              maxLength={40}
              placeholder="Equipo"
              onChange={(e) => cambiarEquipo(e.target.value)}
              className={`${claseEntrada} min-w-40 flex-1`}
            />
            <datalist id="grid-roster-teams">
              {equipos.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <input
              aria-label="Color del equipo"
              type="color"
              value={formulario.color}
              onChange={(e) => establecerFormulario((f) => ({ ...f, color: e.target.value }))}
              className="h-10 w-14 cursor-pointer border border-field-border bg-field p-1"
            />
          </div>

          <CampoFoto
            etiqueta="Foto del piloto"
            valor={formulario.photo}
            nombreBusqueda={formulario.name}
            alCambiar={(url, coincidencia) =>
              establecerFormulario((f) => ({
                ...f,
                photo: url,
                name: f.name || coincidencia?.name || "",
                number: f.number || (coincidencia?.number.replace(/\D/g, "").slice(0, 2) ?? ""),
              }))
            }
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={guardar.isPending || formulario.name.trim() === ""}
              onClick={() => guardar.mutate()}
              className={claseBotonPrincipal}
            >
              {guardar.isPending ? "Guardando…" : idEditando ? "Guardar los cambios" : "Añadir a la plantilla"}
            </button>
            {idEditando && (
              <button
                type="button"
                onClick={() => {
                  establecerIdEditando(null)
                  establecerFormulario(VACIO)
                }}
                className={claseBoton}
              >
                Cancelar
              </button>
            )}
          </div>

          {(guardar.isError || quitar.isError) && (
            <p role="alert" className="text-sm text-destructive">
              {mensajeErrorParrilla(guardar.error ?? quitar.error)}
            </p>
          )}
        </div>
      </div>
    </details>
  )
}