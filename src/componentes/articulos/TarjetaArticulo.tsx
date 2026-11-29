import { Link } from "react-router-dom"
import { formatDistanceToNow } from "date-fns"
import { enGB, es } from "date-fns/locale"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { useTraduccionesResumen } from "@/biblioteca/consultas"
import type { ResumenArticulo } from "@/tipos/articulo"
import EtiquetaCategoria from "./EtiquetaCategoria"
import Portada from "./Portada"

export default function TarjetaArticulo({ articulo }: { articulo: ResumenArticulo }) {
  const { lang: idioma } = useIdioma()
  const traducciones = useTraduccionesResumen()

  // En inglés, si hay traducción se usa; si no, se ve el original
  const tr = idioma === "en" ? traducciones.data?.get(articulo.id) : undefined
  const titulo = tr?.title || articulo.title
  const extracto = tr ? tr.excerpt : articulo.excerpt

  return (
    <article className="group relative border border-border bg-card p-5 transition-colors hover:border-azul has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-azul">
      {articulo.image && (
        <div className="mb-4">
          <Portada
            origen={articulo.image}
            alt=""
            focoX={articulo.imageFocusX}
            focoY={articulo.imageFocusY}
            variante="card"
          />
        </div>
      )}

      {/* La etiqueta queda por encima del enlace de la tarjeta para seguir llevando a su sección */}
      <div className="relative z-10 inline-block">
        <EtiquetaCategoria slug={articulo.category} />
      </div>

      <h3 lang={tr ? "en" : undefined} className="mt-3 font-display text-2xl font-bold italic uppercase leading-tight">
        {/* Este enlace se estira por toda la tarjeta (el ::after cubre el cuadrado entero) */}
        <Link
          to={`/articulo/${articulo.slug}`}
          className="transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-azul focus-visible:outline-none"
        >
          {titulo}
        </Link>
      </h3>

      {extracto && (
        <p lang={tr ? "en" : undefined} className="mt-2 font-serif text-sm text-muted-foreground">
          {extracto}
        </p>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        {articulo.author} ·{" "}
        {formatDistanceToNow(new Date(articulo.publishedAt ?? articulo.createdAt), {
          addSuffix: true,
          locale: idioma === "en" ? enGB : es,
        })}
      </p>
    </article>
  )
}