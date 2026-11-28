import { Link, useParams } from "react-router-dom"
import { useT } from "@/componentes/idioma/useT"
import { useArticulo, useArticulos } from "@/biblioteca/consultas"
import { sitio } from "@/biblioteca/sitio"
import VistaArticulo from "@/componentes/articulos/VistaArticulo"
import MensajePagina from "@/componentes/estructura/MensajePagina"

export default function PaginaArticulo() {
  const t = useT()
  const { slug = "" } = useParams<{ slug: string }>()
  const consultaArticulo = useArticulo(slug)
  const consultaTodos = useArticulos()

  if (consultaArticulo.isPending) return <MensajePagina titulo={t("article.loading")} />
  if (consultaArticulo.isError) {
    return (
      <MensajePagina titulo={t("article.errorTitle")}>{t("article.errorText")}</MensajePagina>
    )
  }

  const articulo = consultaArticulo.data
  if (!articulo) {
    return (
      <MensajePagina titulo={t("article.notFoundTitle")}>
        <title>{t("article.notFoundPageTitle", { name: sitio.name })}</title>
        <p>{t("article.notFoundText")}</p>
        <Link to="/" className="mt-6 inline-block font-display text-xl font-bold uppercase italic text-azul">
          {t("article.backHome")}
        </Link>
      </MensajePagina>
    )
  }

  return <VistaArticulo articulo={articulo} todos={consultaTodos.data ?? []} />
}