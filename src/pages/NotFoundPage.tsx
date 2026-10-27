import { Link } from "react-router-dom"
import { useT } from "@/components/language/useT"
import { site } from "@/lib/site"
import PageMessage from "@/components/layout/pageMensaje"

export default function NotFoundPage() {
  const t = useT()

  return (
    <PageMessage title={t("notFound.title")}>
      <title>{t("notFound.pageTitle", { name: site.name })}</title>
      {/* Esta página no debe aparecer en Google */}
      <meta name="robots" content="noindex" />
      <p>{t("notFound.text")}</p>
      <p className="mt-2 text-sm text-muted-foreground">{t("notFound.hint")}</p>
      <Link to="/" className="mt-6 inline-block font-display text-xl font-bold uppercase italic text-azul">
        {t("article.backHome")}
      </Link>
    </PageMessage>
  )
}