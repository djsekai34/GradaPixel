import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { alineacionVacia, esUuid, normalizarAlineacion, type DatosAlineacion } from "@/biblioteca/alineacion"
import { useAlineacionesGuardadas } from "@/biblioteca/consultas-alineacion"
import { borrarAlineacionGuardada, mensajeErrorAlmacen } from "@/biblioteca/almacen-alineacion"
import EditorAlineacion from "./EditorAlineacion"
import { claseBoton, claseBotonPeligro } from "./estilos"

const CLAVE = "gp-lineup-draft"

interface Borrador {
  lineup: DatosAlineacion
  sourceId: string | null
}

function cargarBorrador(): Borrador {
  try {
    const bruto = localStorage.getItem(CLAVE)
    if (bruto) {
      const analizado: unknown = JSON.parse(bruto)
      if (typeof analizado === "object" && analizado !== null) {
        const o = analizado as Record<string, unknown>
        // Borradores antiguos: solo contenían la alineación
        const alineacion = normalizarAlineacion("lineup" in o ? o.lineup : o)
        if (alineacion) return { lineup: alineacion, sourceId: esUuid(o.sourceId) ? o.sourceId : null }
      }
    }
  } catch {
    // Borrador ilegible: se empieza de cero
  }
  return { lineup: alineacionVacia(), sourceId: null }
}

export default function AdminAlineaciones() {
  const clienteConsulta = useQueryClient()
  const guardado = useAlineacionesGuardadas()
  const [borrador, establecerBorrador] = useState<Borrador>(cargarBorrador)

  // El borrador se guarda solo en este navegador
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(borrador))
    } catch {
      // Sin almacenamiento, el borrador se pierde al recargar
    }
  }, [borrador])

  const quitar = useMutation({
    mutationFn: (id: string) => borrarAlineacionGuardada(id),
    onSuccess: (_datos, id) => {
      establecerBorrador((d) => (d.sourceId === id ? { ...d, sourceId: null } : d))
      void clienteConsulta.invalidateQueries({ queryKey: ["saved-lineups"] })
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
              establecerBorrador({ lineup: alineacionVacia(), sourceId: null })
            }
          }}
          className={claseBoton}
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
        {guardado.isPending && <p className="mt-2 text-sm text-muted-foreground">Cargando…</p>}
        {guardado.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            No se han podido cargar. ¿Has ejecutado el SQL de las alineaciones?
          </p>
        )}
        {guardado.data && guardado.data.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Todavía no tienes ninguna. Rellena una abajo y pulsa «Guardar como nueva».
          </p>
        )}

        <ul className="mt-3 space-y-2">
          {guardado.data?.map((s) => (
            <li
              key={s.id}
              className={`flex flex-wrap items-center gap-3 border p-3 ${
                borrador.sourceId === s.id ? "border-azul" : "border-border"
              }`}
            >
              <div className="min-w-40 flex-1">
                <p className="font-display text-xl font-bold italic uppercase leading-tight">{s.name}</p>
                <p className="text-xs text-muted-foreground">
                  {s.lineup.team || "Sin equipo"} · {s.lineup.formation} · actualizada el{" "}
                  {format(new Date(s.updatedAt), "d MMM yyyy, HH:mm", { locale: es })}
                  {borrador.sourceId === s.id ? " · la estás editando" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => establecerBorrador({ lineup: s.lineup, sourceId: s.id })}
                className={claseBoton}
              >
                Abrir
              </button>
              <button
                type="button"
                disabled={quitar.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      `¿Borrar la alineación «${s.name}»? Los artículos que la usen no cambian, porque tienen su propia copia.`
                    )
                  ) {
                    quitar.mutate(s.id)
                  }
                }}
                className={claseBotonPeligro}
              >
                Borrar
              </button>
            </li>
          ))}
        </ul>
        {quitar.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {mensajeErrorAlmacen(quitar.error)}
          </p>
        )}
      </div>

      <div className="mt-6">
        <EditorAlineacion
          valor={borrador.lineup}
          idProcedencia={borrador.sourceId}
          alCambiar={(alineacion, idProcedencia) => establecerBorrador({ lineup: alineacion, sourceId: idProcedencia })}
        />
      </div>
    </section>
  )
}