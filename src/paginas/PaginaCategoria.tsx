import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { coloresCategoria, type Categoria } from "@/biblioteca/categorias"
import { useArticulos, useCategorias } from "@/biblioteca/consultas"
import type { ResumenArticulo } from "@/tipos/articulo"
import TarjetaArticulo from "@/componentes/articulos/TarjetaArticulo"
import MensajePagina from "@/componentes/estructura/MensajePagina"

const TAMANO_PAGINA = 8

function ContenidoCategoria({
  categoria,
  categorias,
  articulos,
}: {
  categoria: Categoria
  categorias: Categoria[]
  articulos: ResumenArticulo[]
}) {
  const [visible, establecerVisible] = useState(TAMANO_PAGINA)

  const lista = articulos.filter((a) => a.category === categoria.slug)
  const otros = categorias.filter((c) => c.slug !== categoria.slug)

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <title>{`${categoria.name} | Grada Pixel`}</title>
      <meta name="description" content={`Últimas noticias de ${categoria.name} en Grada Pixel.`} />

      <header>
        <h1
          className={`inline-block -skew-x-12 px-6 py-1 font-display text-5xl font-bold uppercase italic leading-tight md:text-7xl ${coloresCategoria[categoria.color]}`}
        >
          {categoria.name}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {lista.length === 1 ? "1 artículo" : `${lista.length} artículos`}
        </p>
      </header>

      {lista.length === 0 ? (
        <p className="mt-10 font-serif text-lg text-muted-foreground">
          Todavía no hay artículos en esta sección. Vuelve pronto.
        </p>
      ) : (
        <>
          <section aria-label={`Artículos de ${categoria.name}`} className="mt-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {lista.slice(0, visible).map((a) => (
                <TarjetaArticulo key={a.slug} articulo={a} />
              ))}
            </div>
          </section>

          {visible < lista.length && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => establecerVisible((v) => v + TAMANO_PAGINA)}
                className="border border-border px-6 py-2 font-display text-lg font-bold uppercase italic tracking-wide transition-colors hover:border-azul hover:text-azul"
              >
                Cargar más
              </button>
            </div>
          )}
        </>
      )}

      {otros.length > 0 && (
        <nav aria-label="Otras secciones" className="mt-16 border-t border-border pt-8">
          <h2 className="font-display text-2xl font-bold italic uppercase">
            Otras <span className="text-azul">secciones</span>
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {otros.map((c) => (
              <Link
                key={c.slug}
                to={`/categoria/${c.slug}`}
                className={`inline-block -skew-x-12 px-4 py-1 font-display text-lg font-bold uppercase italic tracking-wide transition-opacity hover:opacity-80 ${coloresCategoria[c.color]}`}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </main>
  )
}

export default function PaginaCategoria() {
  const { slug = "" } = useParams<{ slug: string }>()
  const categorias = useCategorias()
  const articulos = useArticulos()

  if (categorias.isPending || articulos.isPending) return <MensajePagina titulo="Cargando…" />
  if (categorias.isError || articulos.isError) {
    return (
      <MensajePagina titulo="Algo ha fallado">
        No hemos podido cargar la sección. Inténtalo de nuevo en unos minutos.
      </MensajePagina>
    )
  }

  const categoria = categorias.data.find((c) => c.slug === slug)
  if (!categoria) {
    return (
      <MensajePagina titulo="Sección no encontrada">
        <title>Sección no encontrada | Grada Pixel</title>
        <p>Esta sección no existe o ha cambiado de dirección.</p>
        <Link to="/" className="mt-6 inline-block font-display text-xl font-bold uppercase italic text-azul">
          Volver a la portada
        </Link>
      </MensajePagina>
    )
  }

  // key: al cambiar de sección se reinicia el «Cargar más»
  return (
    <ContenidoCategoria
      key={categoria.slug}
      categoria={categoria}
      categorias={categorias.data}
      articulos={articulos.data}
    />
  )
}