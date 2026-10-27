import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  fetchAdminTranslation,
  fetchTranslationUsage,
  saveTranslationEdits,
  translateArticle,
} from "@/lib/translations"
import { buttonClass, inputClass, primaryButtonClass } from "./ui"

interface Props {
  articleId: string
  published: boolean // si el artículo está guardado como publicado
  dirty: boolean // si hay cambios sin guardar
}

export default function TranslationPanel({ articleId, published, dirty }: Props) {
  const queryClient = useQueryClient()
  const translation = useQuery({
    queryKey: ["admin-translation", articleId],
    queryFn: () => fetchAdminTranslation(articleId),
  })
  const usage = useQuery({
    queryKey: ["translation-usage"],
    queryFn: fetchTranslationUsage,
    staleTime: 60_000,
    retry: false,
  })

  const [title, setTitle] = useState<string | null>(null)
  const [excerpt, setExcerpt] = useState<string | null>(null)

  function refresh() {
    setTitle(null)
    setExcerpt(null)
    void queryClient.invalidateQueries({ queryKey: ["admin-translation"] })
    void queryClient.invalidateQueries({ queryKey: ["translation-usage"] })
    void queryClient.invalidateQueries({ queryKey: ["article-translation"] })
    void queryClient.invalidateQueries({ queryKey: ["translations-summary"] })
  }

  const data = translation.data
  const shownTitle = title ?? data?.title ?? ""
  const shownExcerpt = excerpt ?? data?.excerpt ?? ""
  const edited = title !== null || excerpt !== null

  const translate = useMutation({
    mutationFn: (force: boolean) => translateArticle(articleId, force),
    onSuccess: refresh,
  })
  const saveEdits = useMutation({
    mutationFn: () => saveTranslationEdits(articleId, { title: shownTitle, excerpt: shownExcerpt }),
    onSuccess: refresh,
  })

  const canTranslate = published && !dirty && !translate.isPending

  return (
    <fieldset className="space-y-3 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">Versión en inglés</legend>

      {translation.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {translation.isError && (
        <p role="alert" className="text-sm text-destructive">
          No se ha podido cargar la traducción. ¿Has ejecutado el SQL de las traducciones?
        </p>
      )}

      {translation.isSuccess && (
        <p className="text-sm">
          {data
            ? `Traducido el ${format(new Date(data.updatedAt), "d 'de' MMMM 'a las' HH:mm", { locale: es })}${
                data.auto ? " (automática)" : " (con correcciones tuyas)"
              }.`
            : "Todavía no hay traducción de este artículo."}
        </p>
      )}

      {!published && (
        <p className="text-sm text-muted-foreground">
          La traducción se hace al guardar el artículo como «Publicado».
        </p>
      )}
      {dirty && published && (
        <p className="text-sm text-muted-foreground">Guarda los cambios antes de traducir.</p>
      )}

      {usage.data && usage.data.limit > 0 && (
        <p className="text-xs text-muted-foreground">
          Cuota de DeepL este mes: {usage.data.used.toLocaleString("es-ES")} de{" "}
          {usage.data.limit.toLocaleString("es-ES")} caracteres.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!canTranslate}
          onClick={() => translate.mutate(false)}
          className={primaryButtonClass}
        >
          {translate.isPending ? "Traduciendo…" : data ? "Actualizar traducción" : "Traducir ahora"}
        </button>
        {data && (
          <button
            type="button"
            disabled={!canTranslate}
            onClick={() => {
              if (window.confirm("Se volverá a traducir todo y se perderán tus correcciones en inglés. ¿Continuar?")) {
                translate.mutate(true)
              }
            }}
            className={buttonClass}
          >
            Retraducir y sobrescribir
          </button>
        )}
      </div>

      {translate.isSuccess && (
        <p role="status" className="text-sm">
          {translate.data.status === "unchanged"
            ? "La traducción ya estaba al día."
            : "Traducción actualizada."}
        </p>
      )}
      {translate.isError && (
        <p role="alert" className="text-sm text-destructive">
          {translate.error instanceof Error ? translate.error.message : "No se ha podido traducir."}
        </p>
      )}

      {data && (
        <div className="space-y-3 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">
            Las traducciones automáticas conviene revisarlas, sobre todo los nombres propios y las
            expresiones. Aquí puedes corregir el título y el resumen. El resto del texto se corrige
            escribiéndolo bien en español y volviendo a traducir.
          </p>
          <div>
            <label htmlFor={`en-title-${articleId}`} className="mb-1 block text-sm font-bold">
              Título en inglés
            </label>
            <input
              id={`en-title-${articleId}`}
              lang="en"
              value={shownTitle}
              maxLength={400}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={`en-excerpt-${articleId}`} className="mb-1 block text-sm font-bold">
              Resumen en inglés
            </label>
            <textarea
              id={`en-excerpt-${articleId}`}
              lang="en"
              rows={3}
              value={shownExcerpt}
              maxLength={1000}
              onChange={(e) => setExcerpt(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            type="button"
            disabled={!edited || saveEdits.isPending || shownTitle.trim() === ""}
            onClick={() => saveEdits.mutate()}
            className={buttonClass}
          >
            {saveEdits.isPending ? "Guardando…" : "Guardar correcciones"}
          </button>
          {saveEdits.isError && (
            <p role="alert" className="text-sm text-destructive">
              No se han podido guardar las correcciones.
            </p>
          )}
        </div>
      )}
    </fieldset>
  )
}