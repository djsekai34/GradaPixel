import { useEffect, useRef } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { X } from "lucide-react"
import type { DatosAlineacion } from "@/biblioteca/alineacion"
import { useAlineacionesGuardadas } from "@/biblioteca/consultas-alineacion"
import { claseBoton, claseBotonPrincipal } from "./estilos"

interface Propiedades {
  abierto: boolean
  alCerrar: () => void
  alElegir: (alineacion: DatosAlineacion | null, idProcedencia: string | null) => void
}

export default function SelectorAlineacion({ abierto, alCerrar, alElegir }: Propiedades) {
  const ref = useRef<HTMLDialogElement>(null)
  const guardado = useAlineacionesGuardadas()

  // El navegador se encarga de bloquear el resto de la página, mover el foco y cerrar con Esc
  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (abierto && !dialogo.open) dialogo.showModal()
    if (!abierto && dialogo.open) dialogo.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      aria-label="Elegir una alineación"
      onClose={alCerrar}
      onClick={(e) => {
        if (e.target === e.currentTarget) alCerrar()
      }}
      className="m-auto max-h-[85vh] w-[min(94vw,36rem)] overflow-y-auto border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/60"
    >
      {abierto && (
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold italic uppercase">
              Añadir una <span className="text-azul">alineación</span>
            </h2>
            <button
              type="button"
              onClick={alCerrar}
              aria-label="Cerrar"
              className="inline-flex size-9 items-center justify-center border border-border hover:border-foreground"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <button type="button" onClick={() => alElegir(null, null)} className={claseBotonPrincipal}>
            Empezar en blanco
          </button>

          <div>
            <p className="mb-2 text-sm font-bold">O usar una guardada</p>
            <p className="mb-2 text-xs text-muted-foreground">
              Se copia al artículo: si luego la cambias aquí, la alineación guardada no se toca.
            </p>

            {guardado.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
            {guardado.isError && (
              <p role="alert" className="text-sm text-destructive">
                No se han podido cargar tus alineaciones. ¿Has ejecutado el SQL?
              </p>
            )}
            {guardado.data && guardado.data.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Todavía no tienes ninguna guardada. Se guardan desde el propio bloque, con «Guardar como nueva».
              </p>
            )}

            <ul className="space-y-2">
              {guardado.data?.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 border border-border p-3">
                  <div className="min-w-40 flex-1">
                    <p className="font-display text-lg font-bold italic uppercase leading-tight">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.lineup.team || "Sin equipo"} · {s.lineup.formation} ·{" "}
                      {format(new Date(s.updatedAt), "d MMM yyyy", { locale: es })}
                    </p>
                  </div>
                  <button type="button" onClick={() => alElegir(s.lineup, s.id)} className={claseBoton}>
                    Usar esta
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </dialog>
  )
}