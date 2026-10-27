import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { Command } from "cmdk"
import { motion, useReducedMotion } from "motion/react"
import { format } from "date-fns"
import { enGB, es } from "date-fns/locale"
import { ArrowRight, Search, X } from "lucide-react"
import { useLanguage } from "@/components/language/language-context"
import { useT } from "@/components/language/useT"
import { categoryColors, type Category } from "@/lib/categories"
import { useArticles, useCategories, useSummaryTranslations } from "@/lib/queries"
import { buildIndex, findRanges, runSearch } from "@/lib/search"
import { site } from "@/lib/site"
import type { ArticleSummary } from "@/types/article"

const cardClass =
  "group relative flex cursor-pointer items-center gap-3 overflow-hidden border border-transparent p-2 pl-4 text-foreground transition-all data-[selected=true]:translate-x-1 data-[selected=true]:border-azul data-[selected=true]:bg-brand data-[selected=true]:text-white"

const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:font-display [&_[cmdk-group-heading]]:text-sm [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:italic [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-azul"

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="border border-border bg-background px-1.5 py-0.5 font-sans text-[0.7rem]">{children}</kbd>
}

// Lo que has escrito se resalta como con un rotulador
function Highlight({ text, query }: { text: string; query: string }) {
  const ranges = findRanges(text, query)
  if (ranges.length === 0) return <>{text}</>

  const parts: ReactNode[] = []
  let last = 0
  ranges.forEach(([start, end], i) => {
    if (start > last) parts.push(text.slice(last, start))
    parts.push(
      <mark key={i} className="bg-cat-motor px-0.5 text-black">
        {text.slice(start, end)}
      </mark>
    )
    last = end
  })
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

function Thumb({ article, category }: { article: ArticleSummary; category: Category | undefined }) {
  if (article.image) {
    return (
      <img
        src={article.image}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-14 w-20 shrink-0 object-cover sm:h-16 sm:w-24"
        style={{ objectPosition: `${article.imageFocusX}% ${article.imageFocusY}%` }}
      />
    )
  }
  const chip = category ? categoryColors[category.color] : "bg-muted text-foreground"
  return (
    <span
      aria-hidden="true"
      className={`flex h-14 w-20 shrink-0 items-center justify-center font-display text-3xl font-bold italic sm:h-16 sm:w-24 ${chip}`}
    >
      {(category?.name ?? "N").charAt(0)}
    </span>
  )
}

function ArticleCard({
  article,
  title,
  excerpt,
  category,
  categoryName,
  dateText,
  query,
  order,
  onPick,
}: {
  article: ArticleSummary
  title: string
  excerpt: string
  category: Category | undefined
  categoryName: string
  dateText: string
  query: string
  order: number
  onPick: () => void
}) {
  const chip = category ? categoryColors[category.color] : "bg-muted text-foreground"

  return (
    <Command.Item
      value={`articulo-${article.slug}`}
      onSelect={onPick}
      className={`${cardClass} motion-safe:animate-search-in`}
      style={{ animationDelay: `${Math.min(order, 8) * 35}ms` }}
    >
      {/* Raya con el color de la sección */}
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${chip}`} />

      <Thumb article={article} category={category} />

      <span className="min-w-0 flex-1">
        <span className="mb-1 flex items-center gap-2">
          <span
            className={`inline-block -skew-x-12 px-2 py-0.5 font-display text-[0.7rem] font-bold uppercase italic leading-none tracking-wide ${chip}`}
          >
            {categoryName}
          </span>
          <span className="text-xs opacity-70">{dateText}</span>
        </span>
        <span className="block font-display text-lg font-bold italic uppercase leading-tight sm:text-xl">
          <Highlight text={title} query={query} />
        </span>
        {excerpt && <span className="mt-0.5 line-clamp-1 block text-xs opacity-70">{excerpt}</span>}
      </span>

      <ArrowRight
        size={20}
        aria-hidden="true"
        className="mr-1 shrink-0 -translate-x-2 opacity-0 transition-all group-data-[selected=true]:translate-x-0 group-data-[selected=true]:opacity-100"
      />
    </Command.Item>
  )
}

function Palette({ onDone }: { onDone: () => void }) {
  const t = useT()
  const { lang } = useLanguage()
  const navigate = useNavigate()
  const articles = useArticles()
  const categories = useCategories()
  const translations = useSummaryTranslations()
  const reduceMotion = useReducedMotion()
  const [query, setQuery] = useState("")

  const dateLocale = lang === "en" ? enGB : es

  // Solo hay traducciones cuando la web está en inglés
  const index = useMemo(
    () =>
      articles.data && categories.data
        ? buildIndex(articles.data, categories.data, translations.data)
        : null,
    [articles.data, categories.data, translations.data]
  )

  const q = query.trim()
  const searching = q.length >= 2
  const results = index && searching ? runSearch(index, q) : []
  const recent = (articles.data ?? []).slice(0, 5)
  const categoryOf = (slug: string) => categories.data?.find((c) => c.slug === slug)
  const showSections = !searching || results.length === 0

  function go(path: string) {
    navigate(path)
    onDone()
  }

  // En inglés, si el artículo está traducido se enseña su traducción
  function card(a: ArticleSummary, order: number, highlight: string) {
    const tr = lang === "en" ? translations.data?.get(a.id) : undefined
    const category = categoryOf(a.category)
    return (
      <ArticleCard
        key={a.slug}
        article={a}
        title={tr?.title || a.title}
        excerpt={tr ? tr.excerpt : a.excerpt}
        category={category}
        categoryName={category?.name ?? t("search.newsFallback")}
        dateText={format(new Date(a.publishedAt ?? a.createdAt), "d MMM yyyy", { locale: dateLocale })}
        query={highlight}
        order={order}
        onPick={() => go(`/articulo/${a.slug}`)}
      />
    )
  }

  const countText =
    results.length === 1 ? t("search.resultOne") : t("search.resultMany", { n: String(results.length) })

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: -18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className="relative"
    >
      {/* Barra con los cinco colores del logo, en movimiento */}
      <div
        aria-hidden="true"
        className="h-1.5 bg-[linear-gradient(90deg,var(--color-cat-lucha),var(--color-cat-futbol),var(--color-cat-baloncesto),var(--color-cat-motor),var(--color-cat-videojuegos),var(--color-cat-lucha))] bg-size-[200%_100%] motion-safe:animate-search-sheen"
      />

      {/* Trama de píxeles, de adorno */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:14px_14px]"
      />

      <Command shouldFilter={false} loop label={t("search.dialog")} className="relative">
        <div className="flex items-center justify-between px-4 pt-3">
          <p className="font-display text-sm font-bold italic uppercase tracking-widest text-azul">
            {t("search.heading", { name: site.name })}
          </p>
          <button
            type="button"
            onClick={onDone}
            aria-label={t("search.close")}
            className="inline-flex size-9 items-center justify-center border border-border bg-background/60 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-border px-4 pt-1 pb-3">
          <span
            aria-hidden="true"
            className="inline-flex size-11 shrink-0 -skew-x-12 items-center justify-center bg-azul text-white"
          >
            <Search size={22} className="skew-x-12" />
          </span>
          <Command.Input
            value={query}
            onValueChange={setQuery}
            placeholder={t("search.placeholder")}
            aria-label={t("search.dialog")}
            className="h-14 w-full bg-transparent font-display text-3xl font-bold italic uppercase text-foreground caret-azul outline-hidden placeholder:text-muted-foreground/60 sm:text-4xl"
          />
        </div>

        <Command.List className="max-h-[min(55vh,26rem)] overflow-y-auto p-2">
          {articles.isPending && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">{t("search.loading")}</p>
          )}
          {articles.isError && (
            <p role="alert" className="px-3 py-8 text-center text-sm text-destructive">
              {t("search.loadError")}
            </p>
          )}

          {searching && (
            <p role="status" className="sr-only">
              {results.length === 0 ? t("search.noResultsSr") : countText}
            </p>
          )}

          {searching && results.length > 0 && (
            <Command.Group
              heading={t("search.groupNews", { n: String(results.length) })}
              className={groupClass}
            >
              {results.map((a, i) => card(a, i, q))}
            </Command.Group>
          )}

          {searching && results.length === 0 && index && (
            <div className="px-3 py-8 text-center">
              <p className="font-display text-2xl font-bold italic uppercase">
                {t("search.noResultsTitle")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t("search.noResultsText", { q })}</p>
            </div>
          )}

          {!searching && recent.length > 0 && (
            <Command.Group heading={t("search.latest")} className={groupClass}>
              {recent.map((a, i) => card(a, i, ""))}
            </Command.Group>
          )}

          {showSections && categories.data && categories.data.length > 0 && (
            <Command.Group
              heading={t("search.sections")}
              className={`${groupClass} [&_[cmdk-group-items]]:flex [&_[cmdk-group-items]]:flex-wrap [&_[cmdk-group-items]]:gap-2.5 [&_[cmdk-group-items]]:px-3 [&_[cmdk-group-items]]:pb-3`}
            >
              {categories.data.map((c) => (
                <Command.Item
                  key={c.slug}
                  value={`seccion-${c.slug}`}
                  onSelect={() => go(`/categoria/${c.slug}`)}
                  className={`cursor-pointer -skew-x-12 px-4 py-1.5 font-display text-lg font-bold italic uppercase tracking-wide transition-transform data-[selected=true]:scale-110 data-[selected=true]:ring-2 data-[selected=true]:ring-foreground ${categoryColors[c.color]}`}
                >
                  {c.name}
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>

        <div className="hidden items-center gap-4 border-t border-border bg-card/60 px-4 py-2 text-xs text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> {t("search.hintMove")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Kbd>{t("search.keyEnter")}</Kbd> {t("search.hintOpen")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Kbd>Esc</Kbd> {t("search.hintClose")}
          </span>
        </div>
      </Command>
    </motion.div>
  )
}

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)

  // El navegador se encarga de bloquear el resto de la página, mover el foco y cerrar con Esc
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={t("search.dialog")}
      onClose={onClose}
      onClick={(e) => {
        // Pulsar en el fondo oscuro cierra la búsqueda
        if (e.target === e.currentTarget) onClose()
      }}
      className="mx-auto mt-[8vh] mb-auto max-h-[84vh] w-[min(94vw,46rem)] overflow-hidden border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-md"
    >
      {open && <Palette onDone={onClose} />}
    </dialog>
  )
}