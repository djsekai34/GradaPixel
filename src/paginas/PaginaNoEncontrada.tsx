import { Link } from "react-router-dom"
import { useT } from "@/componentes/idioma/useT"
import { sitio } from "@/biblioteca/sitio"
import MensajePagina from "@/componentes/estructura/MensajePagina"

export default function PaginaNoEncontrada() {
  const t = useT()

  return (
    <MensajePagina titulo={t("notFound.title")}>
      <title>{t("notFound.pageTitle", { name: sitio.name })}</title>
      {/* Esta página no debe aparecer en Google */}
      <meta name="robots" content="noindex" />
      <p>{t("notFound.text")}</p>
      <p className="mt-2 text-sm text-muted-foreground">{t("notFound.hint")}</p>
      <Link to="/" className="mt-6 inline-block font-display text-xl font-bold uppercase italic text-azul">
        {t("article.backHome")}
      </Link>
    </MensajePagina>
  )
}