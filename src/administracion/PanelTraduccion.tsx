import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  obtenerTraduccionAdmin,
  obtenerUsoTraduccion,
  guardarEdicionesTraduccion,
  traducirArticulo,
} from "@/biblioteca/traducciones"
import { claseBoton, claseEntrada, claseBotonPrincipal } from "./estilos"

interface Propiedades {
  idArticulo: string
  publicado: boolean // si el artículo está guardado como publicado
  modificado: boolean // si hay cambios sin guardar
}

export default function PanelTraduccion({ idArticulo, publicado, modificado }: Propiedades) {
  const clienteConsulta = useQueryClient()
  const traduccion = useQuery({
    queryKey: ["admin-translation", idArticulo],
    queryFn: () => obtenerTraduccionAdmin(idArticulo),
  })
  const uso = useQuery({
    queryKey: ["translation-usage"],
    queryFn: obtenerUsoTraduccion,
    staleTime: 60_000,
    retry: false,
  })

  const [titulo, establecerTitulo] = useState<string | null>(null)
  const [extracto, establecerExtracto] = useState<string | null>(null)

  function refrescar() {
    establecerTitulo(null)
    establecerExtracto(null)
    void clienteConsulta.invalidateQueries({ queryKey: ["admin-translation"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["translation-usage"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["article-translation"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["translations-summary"] })
  }

  const datos = traduccion.data
  const tituloMostrado = titulo ?? datos?.title ?? ""
  const extractoMostrado = extracto ?? datos?.excerpt ?? ""
  const editado = titulo !== null || extracto !== null

  const traducir = useMutation({
    mutationFn: (forzar: boolean) => traducirArticulo(idArticulo, forzar),
    onSuccess: refrescar,
  })
  const guardarEdiciones = useMutation({
    mutationFn: () => guardarEdicionesTraduccion(idArticulo, { title: tituloMostrado, excerpt: extractoMostrado }),
    onSuccess: refrescar,
  })

  const puedeTraducir = publicado && !modificado && !traducir.isPending

  return (
    <fieldset className="space-y-3 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">Versión en inglés</legend>

      {traduccion.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {traduccion.isError && (
        <p role="alert" className="text-sm text-destructive">
          No se ha podido cargar la traducción. ¿Has ejecutado el SQL de las traducciones?
        </p>
      )}

      {traduccion.isSuccess && (
        <p className="text-sm">
          {datos
            ? `Traducido el ${format(new Date(datos.updatedAt), "d 'de' MMMM 'a las' HH:mm", { locale: es })}${
                datos.auto ? " (automática)" : " (con correcciones tuyas)"
              }.`
            : "Todavía no hay traducción de este artículo."}
        </p>
      )}

      {!publicado && (
        <p className="text-sm text-muted-foreground">
          La traducción se hace al guardar el artículo como «Publicado».
        </p>
      )}
      {modificado && publicado && (
        <p className="text-sm text-muted-foreground">Guarda los cambios antes de traducir.</p>
      )}

      {uso.data && uso.data.limit > 0 && (
        <p className="text-xs text-muted-foreground">
          Cuota de DeepL este mes: {uso.data.used.toLocaleString("es-ES")} de{" "}
          {uso.data.limit.toLocaleString("es-ES")} caracteres.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!puedeTraducir}
          onClick={() => traducir.mutate(false)}
          className={claseBotonPrincipal}
        >
          {traducir.isPending ? "Traduciendo…" : datos ? "Actualizar traducción" : "Traducir ahora"}
        </button>
        {datos && (
          <button
            type="button"
            disabled={!puedeTraducir}
            onClick={() => {
              if (window.confirm("Se volverá a traducir todo y se perderán tus correcciones en inglés. ¿Continuar?")) {
                traducir.mutate(true)
              }
            }}
            className={claseBoton}
          >
            Retraducir y sobrescribir
          </button>
        )}
      </div>

      {traducir.isSuccess && (
        <p role="status" className="text-sm">
          {traducir.data.status === "unchanged"
            ? "La traducción ya estaba al día."
            : "Traducción actualizada."}
        </p>
      )}
      {traducir.isError && (
        <p role="alert" className="text-sm text-destructive">
          {traducir.error instanceof Error ? traducir.error.message : "No se ha podido traducir."}
        </p>
      )}

      {datos && (
        <div className="space-y-3 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">
            Las traducciones automáticas conviene revisarlas, sobre todo los nombres propios y las
            expresiones. Aquí puedes corregir el título y el resumen. El resto del texto se corrige
            escribiéndolo bien en español y volviendo a traducir.
          </p>
          <div>
            <label htmlFor={`en-title-${idArticulo}`} className="mb-1 block text-sm font-bold">
              Título en inglés
            </label>
            <input
              id={`en-title-${idArticulo}`}
              lang="en"
              value={tituloMostrado}
              maxLength={400}
              onChange={(e) => establecerTitulo(e.target.value)}
              className={claseEntrada}
            />
          </div>
          <div>
            <label htmlFor={`en-excerpt-${idArticulo}`} className="mb-1 block text-sm font-bold">
              Resumen en inglés
            </label>
            <textarea
              id={`en-excerpt-${idArticulo}`}
              lang="en"
              rows={3}
              value={extractoMostrado}
              maxLength={1000}
              onChange={(e) => establecerExtracto(e.target.value)}
              className={claseEntrada}
            />
          </div>
          <button
            type="button"
            disabled={!editado || guardarEdiciones.isPending || tituloMostrado.trim() === ""}
            onClick={() => guardarEdiciones.mutate()}
            className={claseBoton}
          >
            {guardarEdiciones.isPending ? "Guardando…" : "Guardar correcciones"}
          </button>
          {guardarEdiciones.isError && (
            <p role="alert" className="text-sm text-destructive">
              No se han podido guardar las correcciones.
            </p>
          )}
        </div>
      )}
    </fieldset>
  )
}