import { Link, useParams } from "react-router-dom"
import { useT } from "@/components/language/useT"
import { useArticle, useArticles } from "@/lib/queries"
import { site } from "@/lib/site"
import ArticleView from "@/components/articles/articleView"
import PageMessage from "@/components/layout/pageMensaje"

export default function ArticlePage() {
  const t = useT()
  const { slug = "" } = useParams<{ slug: string }>()
  const articleQuery = useArticle(slug)
  const allQuery = useArticles()

  if (articleQuery.isPending) return <PageMessage title={t("article.loading")} />
  if (articleQuery.isError) {
    return (
      <PageMessage title={t("article.errorTitle")}>{t("article.errorText")}</PageMessage>
    )
  }

  const article = articleQuery.data
  if (!article) {
    return (
      <PageMessage title={t("article.notFoundTitle")}>
        <title>{t("article.notFoundPageTitle", { name: site.name })}</title>
        <p>{t("article.notFoundText")}</p>
        <Link to="/" className="mt-6 inline-block font-display text-xl font-bold uppercase italic text-azul">
          {t("article.backHome")}
        </Link>
      </PageMessage>
    )
  }

  return <ArticleView article={article} all={allQuery.data ?? []} />
}