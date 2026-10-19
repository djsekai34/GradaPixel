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
import type { ArticleSummary } from "@/types/article"
import { buttonClass, dangerButtonClass, primaryButtonClass } from "./ui"

type State = "draft" | "scheduled" | "live"

// Un artículo publicado con la fecha en el futuro está «programado»
function stateOf(a: ArticleSummary, now: number): State {
  if (a.status === "draft") return "draft"
  return a.publishedAt && new Date(a.publishedAt).getTime() > now ? "scheduled" : "live"
}

const badge: Record<State, { label: string; className: string }> = {
  draft: { label: "Borrador", className: "bg-muted text-foreground" },
  scheduled: { label: "Programado", className: "bg-azul text-white" },
  live: { label: "Publicado", className: "bg-cat-futbol text-white" },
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

export default function ArticlesAdmin() {
  const queryClient = useQueryClient()
  const articles = useQuery({ queryKey: ["admin-articles"], queryFn: fetchAdminArticles })
  const categories = useCategories()
  const now = useNow(30_000)

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["admin-articles"] })
    void queryClient.invalidateQueries({ queryKey: ["admin-article"] })
    void queryClient.invalidateQueries({ queryKey: ["articles"] })
    void queryClient.invalidateQueries({ queryKey: ["article"] })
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

  const busy =
    statusMutation.isPending ||
    publishNowMutation.isPending ||
    unscheduleMutation.isPending ||
    deleteMutation.isPending
  const error =
    statusMutation.error ?? publishNowMutation.error ?? unscheduleMutation.error ?? deleteMutation.error
  const categoryName = (slug: string) => categories.data?.find((c) => c.slug === slug)?.name ?? slug

  // Recuento por estado, para el resumen de arriba
  const counts: Record<State, number> = { draft: 0, scheduled: 0, live: 0 }
  for (const a of articles.data ?? []) counts[stateOf(a, now)]++

  return (
    <section aria-label="Artículos">
      <title>Artículos | Administración</title>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold italic uppercase">Artículos</h1>
        <Link to="/admin/articulos/nuevo" className={primaryButtonClass}>
          Nuevo artículo
        </Link>
      </div>

      {articles.data && articles.data.length > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          {counts.live} {counts.live === 1 ? "publicado" : "publicados"} · {counts.scheduled}{" "}
          {counts.scheduled === 1 ? "programado" : "programados"} · {counts.draft}{" "}
          {counts.draft === 1 ? "borrador" : "borradores"}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {errorMessage(error)}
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

      <ul className="mt-6 space-y-3">
        {articles.data?.map((a) => {
          const state = stateOf(a, now)
          const date = new Date(a.publishedAt ?? a.createdAt)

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

              <span
                className={`-skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic ${badge[state].className}`}
              >
                {badge[state].label}
              </span>

              <div className="flex flex-wrap gap-2">
                <Link to={`/admin/articulos/${a.id}`} className={buttonClass}>
                  Editar
                </Link>
                <Link to={`/articulo/${a.slug}`} className={buttonClass}>
                  Ver
                </Link>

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