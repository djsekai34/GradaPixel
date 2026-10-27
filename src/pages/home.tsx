import { Link } from "react-router-dom"
import { useLanguage } from "@/components/language/language-context"
import { useArticles, useSummaryTranslations } from "@/lib/queries"
import ArticleCard from "@/components/articles/articleCard"
import CategoryTag from "@/components/articles/categoryTag"
import PageMessage from "@/components/layout/pageMensaje"

// Cuántas noticias salen en «Últimas noticias» (sin contar la de la portada grande)
const LATEST_COUNT = 4

export default function Home() {
  const { lang } = useLanguage()
  const { data, isPending, isError } = useArticles()
  const translations = useSummaryTranslations()

  if (isPending) return <PageMessage title={lang === "en" ? "Loading…" : "Cargando…"} />
  if (isError) {
    return (
      <PageMessage title={lang === "en" ? "Something went wrong" : "Algo ha fallado"}>
        {lang === "en"
          ? "We couldn't load the news. Please try again in a few minutes."
          : "No hemos podido cargar las noticias. Inténtalo de nuevo en unos minutos."}
      </PageMessage>
    )
  }
  if (data.length === 0) {
    return (
      <PageMessage title={lang === "en" ? "Coming soon" : "Muy pronto"}>
        {lang === "en" ? "There are no published articles yet." : "Todavía no hay artículos publicados."}
      </PageMessage>
    )
  }

  const featured = data.find((a) => a.featured) ?? data[0]

  // Las más recientes (la lista ya viene de la más nueva a la más antigua), menos la de la portada
  const latest = data.filter((a) => a.slug !== featured.slug).slice(0, LATEST_COUNT)

  // El destacado tiene su propia foto y su propio encuadre. Si no los ha tocado, usa los de la portada.
  const heroImage = featured.featureImage ?? featured.image
  const heroX = featured.featureFocusX ?? featured.imageFocusX
  const heroY = featured.featureFocusY ?? featured.imageFocusY

  // En inglés, si el destacado está traducido se usa su traducción
  const tr = lang === "en" ? translations.data?.get(featured.id) : undefined
  const heroTitle = tr?.title || featured.title
  const heroExcerpt = tr ? tr.excerpt : featured.excerpt

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <section
        className={`group relative isolate flex flex-col justify-end overflow-hidden bg-brand p-5 text-white md:p-8 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white ${
          heroImage ? "min-h-56 md:min-h-72" : "transition hover:brightness-110"
        }`}
      >
        {heroImage && (
          <>
            {/* La foto es decorativa: el título ya describe el artículo */}
            <img
              src={heroImage}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
              style={{ objectPosition: `${heroX}% ${heroY}%` }}
            />
            {/* Degradado en el azul de la marca: asegura que el texto se lea sobre cualquier foto */}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-linear-to-t from-brand via-brand/70 to-transparent"
            />
          </>
        )}

        {/* La etiqueta queda por encima del enlace del bloque para seguir llevando a su sección */}
        <div className="relative z-10 w-fit">
          <CategoryTag slug={featured.category} />
        </div>

        <h1
          lang={tr ? "en" : undefined}
          className="mt-3 font-display text-4xl font-bold italic uppercase leading-none [text-shadow:0_2px_12px_rgb(0_0_0/0.6)] md:text-6xl"
        >
          {/* Este enlace se estira por todo el bloque */}
          <Link
            to={`/articulo/${featured.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {heroTitle}
          </Link>
        </h1>
        {heroExcerpt && (
          <p
            lang={tr ? "en" : undefined}
            className="mt-3 max-w-2xl font-serif text-white/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]"
          >
            {heroExcerpt}
          </p>
        )}
      </section>

      {latest.length > 0 && (
        <section aria-label={lang === "en" ? "Latest news" : "Últimas noticias"} className="mt-10">
          <h2 className="font-display text-3xl font-bold italic uppercase">
            {lang === "en" ? (
              <>
                Latest <span className="text-azul">news</span>
              </>
            ) : (
              <>
                Últimas <span className="text-azul">noticias</span>
              </>
            )}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {latest.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}