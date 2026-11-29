import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { DatosAlineacion } from "@/biblioteca/alineacion"
import { usePlantilla, useEquipos } from "@/biblioteca/consultas-alineacion"
import {
  borrarJugadorPlantilla,
  borrarEquipo,
  guardarJugadorPlantilla,
  guardarEquipo,
  mensajeErrorAlmacen,
} from "@/biblioteca/almacen-alineacion"
import CampoFoto from "./CampoFoto"
import { claseBoton, claseBotonPeligro, claseEntrada, claseBotonPrincipal } from "./estilos"
import MejorarFotosPlantilla from "./MejorarFotosPlantilla"

interface Propiedades {
  valor: DatosAlineacion
  alAplicar: (cambios: Partial<DatosAlineacion>) => void
}

function Plantilla({ idEquipo, nombreEquipo }: { idEquipo: string; nombreEquipo: string }) {
  const clienteConsulta = useQueryClient()
  const plantilla = usePlantilla(idEquipo)
  const [nombre, establecerNombre] = useState("")
  const [numero, establecerNumero] = useState("")
  const [foto, establecerFoto] = useState("")

  function refrescar() {
    void clienteConsulta.invalidateQueries({ queryKey: ["lineup-roster", idEquipo] })
  }

  const agregar = useMutation({
    mutationFn: () => guardarJugadorPlantilla(idEquipo, { name: nombre, number: numero, photo: foto }),
    onSuccess: () => {
      establecerNombre("")
      establecerNumero("")
      establecerFoto("")
      refrescar()
    },
  })
  const quitar = useMutation({ mutationFn: (id: string) => borrarJugadorPlantilla(id), onSuccess: refrescar })

  return (
    <details className="border border-border p-3">
      <summary className="cursor-pointer font-display text-lg font-bold italic uppercase">
        Plantilla de {nombreEquipo || "este equipo"}
        {plantilla.data ? ` (${plantilla.data.length})` : ""}
      </summary>

      <div className="mt-3 space-y-4">
        {plantilla.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {plantilla.isError && (
          <p role="alert" className="text-sm text-destructive">
            No se ha podido cargar la plantilla.
          </p>
        )}
        {plantilla.data && plantilla.data.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay jugadores guardados.</p>
        )}

        <ul className="space-y-1.5">
             {plantilla.data && plantilla.data.length > 0 && (
          <MejorarFotosPlantilla idEquipo={idEquipo} jugadores={plantilla.data} />
        )}
          {plantilla.data?.map((p) => (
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
                disabled={quitar.isPending}
                onClick={() => {
                  if (window.confirm(`¿Quitar a ${p.name} de la plantilla?`)) quitar.mutate(p.id)
                }}
                aria-label={`Quitar a ${p.name} de la plantilla`}
                className={claseBotonPeligro}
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
              value={numero}
              placeholder="Nº"
              onChange={(e) => establecerNumero(e.target.value.replace(/\D/g, "").slice(0, 2))}
              className={`${claseEntrada} w-16`}
            />
            <input
              aria-label="Nombre del jugador nuevo"
              value={nombre}
              maxLength={40}
              placeholder="Nombre"
              onChange={(e) => establecerNombre(e.target.value)}
              className={`${claseEntrada} min-w-40 flex-1`}
            />
          </div>
          <CampoFoto
            etiqueta="Foto del jugador nuevo"
            valor={foto}
            nombreBusqueda={nombre}
            alCambiar={(url, coincidencia) => {
              establecerFoto(url)
              if (coincidencia) {
                if (!nombre.trim()) establecerNombre(coincidencia.name)
                if (!numero) establecerNumero(coincidencia.number.replace(/\D/g, "").slice(0, 2))
              }
            }}
          />
          <button
            type="button"
            disabled={agregar.isPending || nombre.trim() === ""}
            onClick={() => agregar.mutate()}
            className={claseBotonPrincipal}
          >
            {agregar.isPending ? "Guardando…" : "Añadir a la plantilla"}
          </button>
          {(agregar.isError || quitar.isError) && (
            <p role="alert" className="text-sm text-destructive">
              {mensajeErrorAlmacen(agregar.error ?? quitar.error)}
            </p>
          )}
        </div>
      </div>
    </details>
  )
}

export default function PanelEquipoAlineacion({ valor, alAplicar }: Propiedades) {
  const clienteConsulta = useQueryClient()
  const equipos = useEquipos()
  const [mensaje, establecerMensaje] = useState<string | null>(null)

  const seleccionado = equipos.data?.find((t) => t.id === valor.teamId)

  const guardar = useMutation({
    mutationFn: () =>
      guardarEquipo(
        {
          name: valor.team,
          primary: valor.primary,
          crest: valor.crest,
          coachName: valor.coach,
          coachPhoto: valor.coachPhoto,
        },
        valor.teamId || null
      ),
    onSuccess: (id) => {
      alAplicar({ teamId: id })
      establecerMensaje(seleccionado ? "Equipo actualizado." : "Equipo guardado.")
      void clienteConsulta.invalidateQueries({ queryKey: ["lineup-teams"] })
    },
  })

  const quitar = useMutation({
    mutationFn: () => borrarEquipo(valor.teamId),
    onSuccess: () => {
      alAplicar({ teamId: "" })
      establecerMensaje("Equipo borrado, con su plantilla.")
      void clienteConsulta.invalidateQueries({ queryKey: ["lineup-teams"] })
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
            value={valor.teamId}
            onChange={(e) => {
              establecerMensaje(null)
              const equipo = equipos.data?.find((t) => t.id === e.target.value)
              if (!equipo) {
                alAplicar({ teamId: "" })
                return
              }
              alAplicar({
                teamId: equipo.id,
                team: equipo.name,
                primary: equipo.primary,
                crest: equipo.crest,
                coach: equipo.coachName,
                coachPhoto: equipo.coachPhoto,
              })
            }}
            className={claseEntrada}
          >
            <option value="">— Ninguno —</option>
            {equipos.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={guardar.isPending || valor.team.trim() === ""}
          onClick={() => {
            establecerMensaje(null)
            guardar.mutate()
          }}
          className={claseBoton}
        >
          {guardar.isPending ? "Guardando…" : seleccionado ? "Actualizar este equipo" : "Guardar este equipo"}
        </button>

        {seleccionado && (
          <button
            type="button"
            disabled={quitar.isPending}
            onClick={() => {
              if (window.confirm(`¿Borrar el equipo «${seleccionado.name}» y toda su plantilla? Las alineaciones ya hechas no cambian.`)) {
                quitar.mutate()
              }
            }}
            className={claseBotonPeligro}
          >
            Borrar equipo
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        El equipo guardado usa el nombre, el color, el escudo y el entrenador que tengas escritos abajo.
        Si cambias el nombre y pulsas «Actualizar», se renombra el equipo guardado.
      </p>

      {equipos.isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar los equipos. ¿Has ejecutado el SQL de este paso?
        </p>
      )}
      {mensaje && (
        <p role="status" className="text-sm">
          {mensaje}
        </p>
      )}
      {(guardar.isError || quitar.isError) && (
        <p role="alert" className="text-sm text-destructive">
          {mensajeErrorAlmacen(guardar.error ?? quitar.error)}
        </p>
      )}

      {valor.teamId && <Plantilla idEquipo={valor.teamId} nombreEquipo={seleccionado?.name ?? valor.team} />}
    </fieldset>
  )
}