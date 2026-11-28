import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { obtenerInformacionBoletin, enviarBoletinArticulo } from "@/biblioteca/boletin"
import { claseBoton } from "./estilos"

interface Propiedades {
  idArticulo: string
  publicado: boolean // si el artículo está ya online (publicado y con la fecha cumplida)
  programadoPara?: string | null // si está programado, su fecha
  modificado: boolean // si hay cambios sin guardar
}

export default function EnvioBoletin({ idArticulo, publicado, programadoPara, modificado }: Propiedades) {
  const clienteConsulta = useQueryClient()
  const informacion = useQuery({
    queryKey: ["newsletter-info", idArticulo],
    queryFn: () => obtenerInformacionBoletin(idArticulo),
  })
  const enviar = useMutation({
    mutationFn: () => enviarBoletinArticulo(idArticulo),
    onSuccess: () => {
      void clienteConsulta.invalidateQueries({ queryKey: ["newsletter-info", idArticulo] })
    },
  })

  const datos = informacion.data

  return (
    <fieldset className="space-y-3 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">Newsletter</legend>

      {informacion.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {informacion.isError && (
        <p role="alert" className="text-sm text-destructive">
          No se ha podido cargar el estado de la newsletter.
        </p>
      )}

      {datos && (
        <>
          <p className="text-sm text-muted-foreground">
            {datos.active} {datos.active === 1 ? "suscriptor confirmado" : "suscriptores confirmados"}
            {datos.pending > 0 ? ` · ${datos.pending} pendientes de confirmar` : ""}.
          </p>

          {datos.sentAt ? (
            <p className="text-sm">
              Aviso enviado el{" "}
              {format(new Date(datos.sentAt), "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })}.
            </p>
          ) : programadoPara ? (
            <p className="text-sm text-muted-foreground">
              Este artículo se publicará el{" "}
              {format(new Date(programadoPara), "d 'de' MMMM 'a las' HH:mm", { locale: es })}.{" "}
              {datos.auto
                ? "El aviso por correo saldrá solo, hasta 5 minutos después de esa hora."
                : "El aviso no saldrá solo: podrás enviarlo desde aquí cuando esté online."}
            </p>
          ) : !publicado ? (
            <p className="text-sm text-muted-foreground">
              Publica y guarda el artículo para poder avisar a los suscriptores.
            </p>
          ) : (
            <>
              {modificado && (
                <p className="text-sm text-muted-foreground">
                  Guarda los cambios antes de enviar, para que el correo lleve la última versión.
                </p>
              )}
              <button
                type="button"
                disabled={modificado || enviar.isPending || datos.active === 0}
                onClick={() => {
                  if (
                    window.confirm(
                      `Se enviará un correo a ${datos.active} suscriptores. No se puede deshacer ni repetir. ¿Continuar?`
                    )
                  ) {
                    enviar.mutate()
                  }
                }}
                className={claseBoton}
              >
                {enviar.isPending ? "Enviando…" : `Enviar aviso a ${datos.active} suscriptores`}
              </button>
            </>
          )}

          {enviar.isSuccess && (
            <p role="status" className="text-sm">
              Enviado a {enviar.data.sent} suscriptores
              {enviar.data.failed > 0 ? `. No se pudo enviar a ${enviar.data.failed}.` : "."}
            </p>
          )}
          {enviar.isError && (
            <p role="alert" className="text-sm text-destructive">
              {enviar.error instanceof Error ? enviar.error.message : "No se ha podido enviar."}
            </p>
          )}
        </>
      )}
    </fieldset>
  )
}