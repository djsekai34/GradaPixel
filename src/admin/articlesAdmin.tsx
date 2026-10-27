import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  deleteArticle,
  errorMessage,
  fetchAdminArticles,
  publishNow,
  setArticleStatus,
  unscheduleArticle,
} from "@/lib/api"
import { useCategories } from "@/lib/queries"
import {
  fetchTranslationStatus,
  translateArticle,
  type TranslationStatus,
} from "@/lib/translations"
import type { ArticleSummary } from "@/types/article"
import { buttonClass, dangerButtonClass, inputClass, primaryButtonClass } from "./ui"

type State = "draft" | "scheduled" | "live"
type Tr = "translated" | "outdated" | "missing" | "draft"
type Filter = "all" | "missing" | "outdated" | "translated"

// Un artículo publicado con la fecha en el futuro está «programado»
function stateOf(a: ArticleSummary, now: number): State {
  if (a.status === "draft") return "draft"
  return a.publishedAt && new Date(a.publishedAt).getTime() > now ? "scheduled" : "live"
}

function translationOf(
  state: State,
  status: TranslationStatus | undefined
): Tr {
  if (!status) return state === "draft" ? "draft" : "missing"
  return status.outdated ? "outdated" : "translated"
}

const badge: Record<State, { label: string; className: string }> = {
  draft: { label: "Borrador", className: "bg-muted text-foreground" },
  scheduled: { label: "Programado", className: "bg-azul text-white" },
  live: { label: "Publicado", className: "bg-cat-futbol text-white" },
}

const trBadge: Record<Tr, { label: string; className: string }> = {
  translated: { label: "EN · Traducido", className: "bg-cat-futbol text-white" },
  outdated: { label: "EN · Desactualizado", className: "bg-cat-baloncesto text-black" },
  missing: { label: "EN · Sin traducir", className: "bg-cat-lucha text-white" },
  draft: { label: "EN · Sin traducir", className: "bg-muted text-foreground" },
}

// La hora actual, que se actualiza sola: así un artículo programado pasa a «Publicado» al llegar su hora
function useNow(everyMs: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

interface Bulk {
  done: number
  total: number
  failed: number
  running: boolean
  message: string | null
}

export default function ArticlesAdmin() {
  const queryClient = useQueryClient()
  const articles = useQuery({ queryKey: ["admin-articles"], queryFn: fetchAdminArticles })
  const statuses = useQuery({ queryKey: ["translation-status"], queryFn: fetchTranslationStatus })
  const categories = useCategories()
  const now = useNow(30_000)
  
  function sortTime(a: ArticleSummary): number {
  const t = Date.parse(a.publishedAt ?? a.createdAt)
  return Number.isFinite(t) ? t : 0
}

  const [filter, setFilter] = useState<Filter>("all")
  const [bulk, setBulk] = useState<Bulk | null>(null)

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["admin-articles"] })
    void queryClient.invalidateQueries({ queryKey: ["admin-article"] })
    void queryClient.invalidateQueries({ queryKey: ["articles"] })
    void queryClient.invalidateQueries({ queryKey: ["article"] })
  }

  function refreshTranslations() {
    void queryClient.invalidateQueries({ queryKey: ["translation-status"] })
    void queryClient.invalidateQueries({ queryKey: ["admin-translation"] })
    void queryClient.invalidateQueries({ queryKey: ["translations-summary"] })
    void queryClient.invalidateQueries({ queryKey: ["article-translation"] })
    void queryClient.invalidateQueries({ queryKey: ["translation-usage"] })
  }

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "draft" | "published" }) =>
      setArticleStatus(id, status),
    onSuccess: refresh,
  })
  const publishNowMutation = useMutation({ mutationFn: (id: string) => publishNow(id), onSuccess: refresh })
  const unscheduleMutation = useMutation({
    mutationFn: (id: string) => unscheduleArticle(id),
    onSuccess: refresh,
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteArticle(id),
    onSuccess: refresh,
  })
  const translateOne = useMutation({
    mutationFn: (id: string) => translateArticle(id),
    onSettled: refreshTranslations,
  })

  const busy =
    statusMutation.isPending ||
    publishNowMutation.isPending ||
    unscheduleMutation.isPending ||
    deleteMutation.isPending
  const error =
    statusMutation.error ?? publishNowMutation.error ?? unscheduleMutation.error ?? deleteMutation.error
  const categoryName = (slug: string) => categories.data?.find((c) => c.slug === slug)?.name ?? slug

  const all = [...(articles.data ?? [])].sort(
    (a, b) => sortTime(b) - sortTime(a) || Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )
    const withState = all.map((a) => {
    const state = stateOf(a, now)
    return { a, state, tr: translationOf(state, statuses.data?.get(a.id)) }
  })

  // Recuentos: los borradores no cuentan, porque se traducen al publicar
  const counts = { live: 0, scheduled: 0, draft: 0, translated: 0, outdated: 0, missing: 0 }
  for (const { state, tr } of withState) {
    counts[state]++
    if (state !== "draft") {
      if (tr === "translated") counts.translated++
      else if (tr === "outdated") counts.outdated++
      else counts.missing++
    }
  }

  const pending = withState.filter(({ state, tr }) => state !== "draft" && (tr === "missing" || tr === "outdated"))

  const visible = withState.filter(({ tr, state }) => {
    if (filter === "all") return true
    if (state === "draft" && tr === "draft") return false
    if (filter === "missing") return tr === "missing"
    if (filter === "outdated") return tr === "outdated"
    return tr === "translated"
  })

  async function translateAll() {
    const targets = pending.map((p) => p.a)
    if (targets.length === 0) return
    if (
      !window.confirm(
        `Se van a traducir ${targets.length} ${targets.length === 1 ? "artículo" : "artículos"} una sola vez. ` +
          "Cada uno gasta caracteres de tu cuota mensual de DeepL. ¿Continuar?"
      )
    ) {
      return
    }

    let failed = 0
    setBulk({ done: 0, total: targets.length, failed: 0, running: true, message: null })

    for (let i = 0; i < targets.length; i++) {
      try {
        await translateArticle(targets[i].id)
      } catch (e) {
        failed++
        const message = e instanceof Error ? e.message : ""
        // Si se agota la cuota, no tiene sentido seguir
        if (/cuota/i.test(message)) {
          setBulk({ done: i, total: targets.length, failed, running: false, message })
          refreshTranslations()
          return
        }
      }
      setBulk({ done: i + 1, total: targets.length, failed, running: true, message: null })
    }

    setBulk({ done: targets.length, total: targets.length, failed, running: false, message: null })
    refreshTranslations()
  }

  return (
    <section aria-label="Artículos">
      <title>Artículos | Administración</title>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold italic uppercase">Artículos</h1>
        <Link to="/admin/articulos/nuevo" className={primaryButtonClass}>
          Nuevo artículo
        </Link>
      </div>

      {all.length > 0 && (
        <div className="mt-3 space-y-1 text-sm text-muted-foreground">
          <p>
            {counts.live} {counts.live === 1 ? "publicado" : "publicados"} · {counts.scheduled}{" "}
            {counts.scheduled === 1 ? "programado" : "programados"} · {counts.draft}{" "}
            {counts.draft === 1 ? "borrador" : "borradores"}
          </p>
          {statuses.isSuccess && (
            <p>
              Traducción al inglés: {counts.translated} {counts.translated === 1 ? "traducido" : "traducidos"} ·{" "}
              {counts.outdated} {counts.outdated === 1 ? "desactualizado" : "desactualizados"} ·{" "}
              {counts.missing} sin traducir
            </p>
          )}
          {statuses.isError && (
            <p role="alert" className="text-destructive">
              No se ha podido cargar el estado de las traducciones. ¿Has ejecutado el SQL de las traducciones?
            </p>
          )}
        </div>
      )}

      {statuses.isSuccess && all.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label htmlFor="tr-filter" className="text-sm font-bold">
            Ver
          </label>
          <select
            id="tr-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as Filter)}
            className={`${inputClass} w-auto`}
          >
            <option value="all">Todos los artículos</option>
            <option value="missing">Sin traducir</option>
            <option value="outdated">Desactualizados</option>
            <option value="translated">Traducidos</option>
          </select>

          {pending.length > 0 && (
            <button
              type="button"
              disabled={bulk?.running === true || translateOne.isPending}
              onClick={() => void translateAll()}
              className={buttonClass}
            >
              {bulk?.running ? "Traduciendo…" : `Traducir los que faltan (${pending.length})`}
            </button>
          )}
        </div>
      )}

      {bulk && (
        <p role="status" className="mt-3 text-sm">
          {bulk.running
            ? `Traduciendo: ${bulk.done} de ${bulk.total}…`
            : bulk.message
              ? `${bulk.message} Se han traducido ${bulk.done} de ${bulk.total}.`
              : `Terminado: ${bulk.done - bulk.failed} traducidos${
                  bulk.failed > 0 ? ` y ${bulk.failed} con error (puedes reintentarlos desde su fila)` : ""
                }.`}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {errorMessage(error)}
        </p>
      )}
      {translateOne.isError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {translateOne.error instanceof Error ? translateOne.error.message : "No se ha podido traducir."}
        </p>
      )}

      {articles.isPending && <p className="mt-6 text-muted-foreground">Cargando…</p>}
      {articles.isError && (
        <p role="alert" className="mt-6 text-destructive">
          No se han podido cargar los artículos.
        </p>
      )}

      {articles.data && articles.data.length === 0 && (
        <p className="mt-6 font-serif text-muted-foreground">
          Todavía no hay artículos. Pulsa «Nuevo artículo» para escribir el primero.
        </p>
      )}
      {articles.data && articles.data.length > 0 && visible.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">No hay ningún artículo con ese filtro.</p>
      )}

      <ul className="mt-6 space-y-3">
        {visible.map(({ a, state, tr }) => {
          const date = new Date(a.publishedAt ?? a.createdAt)
          const translating = translateOne.isPending && translateOne.variables === a.id

          return (
            <li
              key={a.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-3 border border-border bg-card p-4"
            >
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-display text-2xl font-bold italic uppercase leading-tight">
                  {a.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {categoryName(a.category)} ·{" "}
                  {state === "scheduled" ? "Se publica el " : ""}
                  {format(date, "d MMM yyyy, HH:mm", { locale: es })}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`-skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic ${badge[state].className}`}
                >
                  {badge[state].label}
                </span>
                {statuses.isSuccess && (
                  <span
                    title={
                      tr === "draft"
                        ? "Los borradores se traducen al publicarlos."
                        : tr === "outdated"
                          ? "Se ha editado el artículo después de traducirlo."
                          : undefined
                    }
                    className={`-skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic ${trBadge[tr].className}`}
                  >
                    {trBadge[tr].label}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Link to={`/admin/articulos/${a.id}`} className={buttonClass}>
                  Editar
                </Link>
                <Link to={`/articulo/${a.slug}`} className={buttonClass}>
                  Ver
                </Link>

                {state !== "draft" && (tr === "missing" || tr === "outdated") && (
                  <button
                    type="button"
                    disabled={translateOne.isPending || bulk?.running === true}
                    onClick={() => translateOne.mutate(a.id)}
                    className={buttonClass}
                  >
                    {translating ? "Traduciendo…" : "Traducir"}
                  </button>
                )}

                {state === "draft" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => statusMutation.mutate({ id: a.id, status: "published" })}
                    className={buttonClass}
                  >
                    Publicar
                  </button>
                )}

                {state === "scheduled" && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => publishNowMutation.mutate(a.id)}
                      className={buttonClass}
                    >
                      Publicar ahora
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => unscheduleMutation.mutate(a.id)}
                      className={buttonClass}
                    >
                      Quitar programación
                    </button>
                  </>
                )}

                {state === "live" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => statusMutation.mutate({ id: a.id, status: "draft" })}
                    className={buttonClass}
                  >
                    Despublicar
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(`¿Borrar «${a.title}»? No se puede deshacer.`)) {
                      deleteMutation.mutate(a.id)
                    }
                  }}
                  className={dangerButtonClass}
                >
                  Borrar
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}