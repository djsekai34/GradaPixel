import { Link } from "react-router-dom"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { useArticulos, useTraduccionesResumen } from "@/biblioteca/consultas"
import TarjetaArticulo from "@/componentes/articulos/TarjetaArticulo"
import EtiquetaCategoria from "@/componentes/articulos/EtiquetaCategoria"
import MensajePagina from "@/componentes/estructura/MensajePagina"

// Cuántas noticias salen en «Últimas noticias» (sin contar la de la portada grande)
const CANTIDAD_ULTIMAS_NOTICIAS = 4

export default function Inicio() {
  const { lang: idioma } = useIdioma()
  const { data: datos, isPending: estaPendiente, isError: esError } = useArticulos()
  const traducciones = useTraduccionesResumen()

  if (estaPendiente) return <MensajePagina titulo={idioma === "en" ? "Loading…" : "Cargando…"} />
  if (esError) {
    return (
      <MensajePagina titulo={idioma === "en" ? "Something went wrong" : "Algo ha fallado"}>
        {idioma === "en"
          ? "We couldn't load the news. Please try again in a few minutes."
          : "No hemos podido cargar las noticias. Inténtalo de nuevo en unos minutos."}
      </MensajePagina>
    )
  }
  if (datos.length === 0) {
    return (
      <MensajePagina titulo={idioma === "en" ? "Coming soon" : "Muy pronto"}>
        {idioma === "en" ? "There are no published articles yet." : "Todavía no hay artículos publicados."}
      </MensajePagina>
    )
  }

  const destacado = datos.find((a) => a.featured) ?? datos[0]

  // Las más recientes (la lista ya viene de la más nueva a la más antigua), menos la de la portada
  const ultimasNoticias = datos.filter((a) => a.slug !== destacado.slug).slice(0, CANTIDAD_ULTIMAS_NOTICIAS)

  // El destacado tiene su propia foto y su propio encuadre. Si no los ha tocado, usa los de la portada.
  const imagenDestacado = destacado.featureImage ?? destacado.image
  const destacadoX = destacado.featureFocusX ?? destacado.imageFocusX
  const destacadoY = destacado.featureFocusY ?? destacado.imageFocusY

  // En inglés, si el destacado está traducido se usa su traducción
  const tr = idioma === "en" ? traducciones.data?.get(destacado.id) : undefined
  const tituloDestacado = tr?.title || destacado.title
  const extractoDestacado = tr ? tr.excerpt : destacado.excerpt

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <section
        className={`group relative isolate flex flex-col justify-end overflow-hidden bg-brand p-5 text-white md:p-8 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white ${
          imagenDestacado ? "min-h-56 md:min-h-72" : "transition hover:brightness-110"
        }`}
      >
        {imagenDestacado && (
          <>
            {/* La foto es decorativa: el título ya describe el artículo */}
            <img
              src={imagenDestacado}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
              style={{ objectPosition: `${destacadoX}% ${destacadoY}%` }}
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
          <EtiquetaCategoria slug={destacado.category} />
        </div>

        <h1
          lang={tr ? "en" : undefined}
          className="mt-3 font-display text-4xl font-bold italic uppercase leading-none [text-shadow:0_2px_12px_rgb(0_0_0/0.6)] md:text-6xl"
        >
          {/* Este enlace se estira por todo el bloque */}
          <Link
            to={`/articulo/${destacado.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {tituloDestacado}
          </Link>
        </h1>
        {extractoDestacado && (
          <p
            lang={tr ? "en" : undefined}
            className="mt-3 max-w-2xl font-serif text-white/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]"
          >
            {extractoDestacado}
          </p>
        )}
      </section>

      {ultimasNoticias.length > 0 && (
        <section aria-label={idioma === "en" ? "Latest news" : "Últimas noticias"} className="mt-10">
          <h2 className="font-display text-3xl font-bold italic uppercase">
            {idioma === "en" ? (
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
            {ultimasNoticias.map((a) => (
              <TarjetaArticulo key={a.slug} articulo={a} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}