import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useT } from "@/componentes/idioma/useT"
import { Rating } from "@/componentes/reui/rating"
import { valoracionesHabilitadas } from "@/biblioteca/supabase"
import { obtenerMiVoto, obtenerValoracion, guardarMiVoto, voto } from "@/biblioteca/valoraciones"

export default function VotacionArticulo({ slug }: { slug: string }) {
  const t = useT()
  const clienteConsulta = useQueryClient()
  const [miVoto, establecerMiVoto] = useState<number | null>(() => obtenerMiVoto(slug))

  const resultados = useQuery({
    queryKey: ["rating", slug],
    queryFn: () => obtenerValoracion(slug),
    enabled: valoracionesHabilitadas && miVoto !== null,
  })

  const mutacion = useMutation({
    mutationFn: (valor: number) => voto(slug, valor),
    onSuccess: (datos, valor) => {
      guardarMiVoto(slug, valor)
      establecerMiVoto(valor)
      clienteConsulta.setQueryData(["rating", slug], datos)
    },
  })

  if (!valoracionesHabilitadas) return null

  function manejarVoto(valor: number) {
    if (!Number.isInteger(valor) || valor < 1 || valor > 5) return
    mutacion.mutate(valor)
  }

  const textoVotos = (n: number) => (n === 1 ? t("voting.voteOne") : t("voting.voteMany", { n: String(n) }))

  return (
    <section aria-label={t("voting.aria")} className="mt-10 border-t border-border pt-6">
      <h2 className="font-display text-2xl font-bold italic uppercase">
        {miVoto === null ? t("voting.askTitle") : t("voting.thanksTitle")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {miVoto === null ? t("voting.askText") : t("voting.changeText")}
      </p>

      <div className="mt-3 flex items-center gap-3">
        <Rating rating={miVoto ?? 0} editable onRatingChange={manejarVoto} />
        {mutacion.isPending && (
          <span className="text-sm text-muted-foreground">{t("voting.sending")}</span>
        )}
      </div>

      {mutacion.isError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t("voting.saveError")}
        </p>
      )}

      {miVoto !== null && (
        <div className="mt-6">
          <p className="font-display text-base font-bold uppercase italic text-muted-foreground">
            {t("voting.averageTitle")}
          </p>

          {resultados.isPending && (
            <p className="mt-2 text-sm text-muted-foreground">{t("voting.loading")}</p>
          )}

          {resultados.isError && (
            <p className="mt-2 text-sm text-muted-foreground">{t("voting.loadError")}</p>
          )}

          {resultados.data && (
            <div
              className="mt-2 flex items-center gap-3"
              role="img"
              aria-label={t("voting.averageAria", {
                avg: String(resultados.data.average),
                votes: textoVotos(resultados.data.votes),
              })}
            >
              <Rating rating={resultados.data.average} />
              <span className="font-display text-xl font-bold italic leading-none">
                {resultados.data.average.toFixed(1)}
                <span className="text-muted-foreground">/5</span>
              </span>
              <span className="text-sm text-muted-foreground">{textoVotos(resultados.data.votes)}</span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}