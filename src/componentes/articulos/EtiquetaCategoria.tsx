import { Link } from "react-router-dom"
import { coloresCategoria } from "@/biblioteca/categorias"
import { useCategorias } from "@/biblioteca/consultas"

export default function EtiquetaCategoria({ slug }: { slug: string }) {
  const { data: datos } = useCategorias()
  const categoria = datos?.find((c) => c.slug === slug)
  if (!categoria) return null

  return (
    <Link
      to={`/categoria/${categoria.slug}`}
      className={`inline-block -skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic tracking-wide transition-opacity hover:opacity-80 ${coloresCategoria[categoria.color]}`}
    >
      {categoria.name}
    </Link>
  )
}