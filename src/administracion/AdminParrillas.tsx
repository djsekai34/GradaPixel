import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { parrillaVacia, normalizarParrilla, type DatosParrilla } from "@/biblioteca/parrilla"
import { useParrillasGuardadas } from "@/biblioteca/consultas-parrilla"
import { borrarParrillaGuardada, mensajeErrorParrilla } from "@/biblioteca/almacen-parrilla"
import { esUuid } from "@/biblioteca/alineacion"
import EditorParrilla from "./EditorParrilla"
import { claseBoton, claseBotonPeligro } from "./estilos"

const CLAVE = "gp-grid-draft"

interface Borrador {
  grid: DatosParrilla
  sourceId: string | null
}

function cargarBorrador(): Borrador {
  try {
    const bruto = localStorage.getItem(CLAVE)
    if (bruto) {
      const analizado: unknown = JSON.parse(bruto)
      if (typeof analizado === "object" && analizado !== null) {
        const o = analizado as Record<string, unknown>
        const parrilla = normalizarParrilla(o.grid)
        if (parrilla) return { grid: parrilla, sourceId: esUuid(o.sourceId) ? o.sourceId : null }
      }
    }
  } catch {
    // Borrador ilegible: se empieza de cero
  }
  return { grid: parrillaVacia(), sourceId: null }
}

export default function AdminParrillas() {
  const clienteConsulta = useQueryClient()
  const guardado = useParrillasGuardadas()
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
    mutationFn: (id: string) => borrarParrillaGuardada(id),
    onSuccess: (_datos, id) => {
      establecerBorrador((d) => (d.sourceId === id ? { ...d, sourceId: null } : d))
      void clienteConsulta.invalidateQueries({ queryKey: ["saved-grids"] })
    },
  })

  return (
    <section aria-label="Parrillas de F1">
      <title>Parrillas F1 | Administración</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold italic uppercase">Parrillas F1</h1>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("¿Empezar una parrilla en blanco? Lo que tengas sin guardar se pierde.")) {
              establecerBorrador({ grid: parrillaVacia(), sourceId: null })
            }
          }}
          className={claseBoton}
        >
          Nueva en blanco
        </button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Crea la parrilla de salida de un gran premio, guárdala y descárgala como imagen. Para ponerla
        dentro de un artículo, usa <strong>«+ Parrilla F1»</strong> en el editor: te deja elegir entre
        las guardadas.
      </p>

      <div className="mt-6 border border-border p-4">
        <h2 className="font-display text-2xl font-bold italic uppercase">
          Mis parrillas <span className="text-azul">guardadas</span>
        </h2>
        {guardado.isPending && <p className="mt-2 text-sm text-muted-foreground">Cargando…</p>}
        {guardado.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            No se han podido cargar. ¿Has ejecutado el SQL de las parrillas?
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
                  {s.grid.drivers.length} coches · actualizada el{" "}
                  {format(new Date(s.updatedAt), "d MMM yyyy, HH:mm", { locale: es })}
                  {borrador.sourceId === s.id ? " · la estás editando" : ""}
                </p>
              </div>
              <button type="button" onClick={() => establecerBorrador({ grid: s.grid, sourceId: s.id })} className={claseBoton}>
                Abrir
              </button>
              <button
                type="button"
                disabled={quitar.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      `¿Borrar la parrilla «${s.name}»? Los artículos que la usen no cambian, porque tienen su propia copia.`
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
            {mensajeErrorParrilla(quitar.error)}
          </p>
        )}
      </div>

      <div className="mt-6">
        <EditorParrilla
          valor={borrador.grid}
          idProcedencia={borrador.sourceId}
          alCambiar={(parrilla, idProcedencia) => establecerBorrador({ grid: parrilla, sourceId: idProcedencia })}
        />
      </div>
    </section>
  )
}