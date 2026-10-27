import { format } from "date-fns"
import { enGB, es } from "date-fns/locale"
import { useLanguage } from "@/components/language/language-context"
import { useArticleTranslation } from "@/lib/queries"
import type { Article, ArticleSummary } from "@/types/article"
import ArticleBody from "./articleBody"
import ArticleVoting from "./articlesvoting"
import ArticleVotingPreview from "./articleVotingPreview"
import CategoryTag from "./categoryTag"
import Cover from "./cover"
import Credit from "./Credit"
import RelatedArticles from "./RelatedArticles"
import ShareButtons from "./shareButtons"

interface Props {
  article: Article
  all: ArticleSummary[] // artículos publicados, para las sugerencias del final
  preview?: boolean
}

export default function ArticleView({ article: original, all, preview = false }: Props) {
  const { lang } = useLanguage()

  // En inglés se usa la traducción guardada. La vista previa del editor siempre enseña el original.
  const wantsEnglish = lang === "en" && !preview
  const translation = useArticleTranslation(original.id, wantsEnglish)
  const tr = wantsEnglish ? (translation.data ?? null) : null
  const english = tr !== null
  const missingEnglish = wantsEnglish && translation.isSuccess && translation.data === null

  const article: Article = tr
    ? {
        ...original,
        title: tr.title,
        excerpt: tr.excerpt,
        imageAlt: tr.imageAlt || original.imageAlt,
        content: tr.content,
      }
    : original

  const shownDate = article.publishedAt ?? article.createdAt
  const hasCoverCredit = Boolean(article.imageCredit?.trim() || article.imageCreditUrl)

  // Publicado con fecha futura: solo lo ve un administrador
  const isScheduled =
    !preview &&
    article.status === "published" &&
    article.publishedAt !== null &&
    new Date(article.publishedAt).getTime() > Date.now()

  const dateText = format(
    new Date(shownDate),
    english ? "d MMMM yyyy, HH:mm" : "d 'de' MMMM 'de' yyyy, HH:mm",
    { locale: english ? enGB : es }
  )

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      {preview ? (
        <>
          <title>{`${article.title} | Grada Pixel`}</title>
          <meta name="robots" content="noindex, nofollow" />
        </>
      ) : (
        <>
          <title>{`${article.title} | Grada Pixel`}</title>
          <meta name="description" content={article.excerpt} />
          <meta property="og:title" content={article.title} />
          <meta property="og:description" content={article.excerpt} />
          {article.image && <meta property="og:image" content={article.image} />}
          <meta property="og:type" content="article" />
        </>
      )}

      {/* Etiqueta flotante: no mueve el diseño del artículo */}
      {(preview || article.status === "draft" || isScheduled) && (
        <p
          role="status"
          className="fixed bottom-4 left-4 z-40 max-w-xs border border-azul bg-background px-3 py-2 text-xs shadow-lg"
        >
          {preview
            ? "Vista previa: sin guardar ni publicar. Los vídeos de YouTube piden permiso antes de cargarse. Cierra esta pestaña para volver al editor."
            : isScheduled && article.publishedAt
              ? `Programado: se publicará el ${format(new Date(article.publishedAt), "d 'de' MMMM 'a las' HH:mm", { locale: es })}. Solo lo ves tú, porque has iniciado sesión como administrador.`
              : "Borrador: solo lo ves tú, porque has iniciado sesión como administrador."}
        </p>
      )}

      {missingEnglish && (
        <p
          role="status"
          lang="en"
          className="mb-6 border border-azul bg-azul/10 px-4 py-2 text-sm"
        >
          This article isn't available in English yet. You are reading the Spanish original.
        </p>
      )}

      <article lang={english ? "en" : "es"}>
        <header className="mx-auto max-w-3xl">
          {article.category && <CategoryTag slug={article.category} />}
          <h1 className="mt-4 font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="mt-4 font-serif text-xl text-muted-foreground">{article.excerpt}</p>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            {english ? "By" : "Por"} <span className="font-bold text-foreground">{article.author}</span> ·{" "}
            <time dateTime={shownDate}>{dateText}</time>
          </p>
        </header>

        {article.image && (
          <figure className="my-8">
            <Cover
              src={article.image}
              alt={article.imageAlt}
              focusX={article.imageFocusX}
              focusY={article.imageFocusY}
              variant="hero"
            />
            {hasCoverCredit && (
              <figcaption className="mt-2 text-sm text-muted-foreground">
                <Credit
                  text={article.imageCredit}
                  url={article.imageCreditUrl}
                  platform={article.imageCreditPlatform}
                  label={english ? "Photo:" : "Foto:"}
                />
              </figcaption>
            )}
          </figure>
        )}

        <div className="mx-auto max-w-3xl">
          <ArticleBody blocks={article.content} lang={english ? "en" : "es"} />
          {preview ? (
            <ArticleVotingPreview />
          ) : (
            article.status === "published" &&
            !isScheduled && <ArticleVoting key={article.slug} slug={article.slug} />
          )}

          <div className="mt-6 border-t border-border pt-6">
            <ShareButtons
              title={article.title}
              url={preview ? `${window.location.origin}/articulo/${article.slug}` : undefined}
            />
          </div>
        </div>
      </article>

      {/* Con «key», cada artículo hace su propio sorteo al abrirse */}
      <RelatedArticles
        key={original.id}
        currentId={original.id}
        currentSlug={original.slug}
        all={all}
      />
    </main>
  )
}