import { format } from "date-fns"
import { enGB, es } from "date-fns/locale"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { useTraduccionArticulo } from "@/biblioteca/consultas"
import type { Articulo, ResumenArticulo } from "@/tipos/articulo"
import CuerpoArticulo from "./CuerpoArticulo"
import VotacionArticulo from "./ValoracionArticulo"
import VistaPreviaVotacionArticulo from "./VistaPreviaVotacionArticulo"
import EtiquetaCategoria from "./EtiquetaCategoria"
import Portada from "./Portada"
import Credito from "./Credito"
import ArticulosRelacionados from "./ArticulosRelacionados"
import BotonesCompartir from "./BotonesCompartir"

interface Propiedades {
  articulo: Articulo
  todos: ResumenArticulo[] // artículos publicados, para las sugerencias del final
  vistaPrevia?: boolean
}

export default function VistaArticulo({ articulo: original, todos, vistaPrevia = false }: Propiedades) {
  const { lang: idioma } = useIdioma()

  // En inglés se usa la traducción guardada. La vista previa del editor siempre enseña el original.
  const quiereIngles = idioma === "en" && !vistaPrevia
  const traduccion = useTraduccionArticulo(original.id, quiereIngles)
  const tr = quiereIngles ? (traduccion.data ?? null) : null
  const ingles = tr !== null
  const faltaIngles = quiereIngles && traduccion.isSuccess && traduccion.data === null

  const articulo: Articulo = tr
    ? {
        ...original,
        title: tr.title,
        excerpt: tr.excerpt,
        imageAlt: tr.imageAlt || original.imageAlt,
        content: tr.content,
      }
    : original

  const fechaMostrada = articulo.publishedAt ?? articulo.createdAt
  const tieneCreditoPortada = Boolean(articulo.imageCredit?.trim() || articulo.imageCreditUrl)

  // Publicado con fecha futura: solo lo ve un administrador
  const esProgramado =
    !vistaPrevia &&
    articulo.status === "published" &&
    articulo.publishedAt !== null &&
    new Date(articulo.publishedAt).getTime() > Date.now()

  const textoFecha = format(
    new Date(fechaMostrada),
    ingles ? "d MMMM yyyy, HH:mm" : "d 'de' MMMM 'de' yyyy, HH:mm",
    { locale: ingles ? enGB : es }
  )

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      {vistaPrevia ? (
        <>
          <title>{`${articulo.title} | Grada Pixel`}</title>
          <meta name="robots" content="noindex, nofollow" />
        </>
      ) : (
        <>
          <title>{`${articulo.title} | Grada Pixel`}</title>
          <meta name="description" content={articulo.excerpt} />
          <meta property="og:title" content={articulo.title} />
          <meta property="og:description" content={articulo.excerpt} />
          {articulo.image && <meta property="og:image" content={articulo.image} />}
          <meta property="og:type" content="article" />
        </>
      )}

      {/* Etiqueta flotante: no mueve el diseño del artículo */}
      {(vistaPrevia || articulo.status === "draft" || esProgramado) && (
        <p
          role="status"
          className="fixed bottom-4 left-4 z-40 max-w-xs border border-azul bg-background px-3 py-2 text-xs shadow-lg"
        >
          {vistaPrevia
            ? "Vista previa: sin guardar ni publicar. Los vídeos de YouTube piden permiso antes de cargarse. Cierra esta pestaña para volver al editor."
            : esProgramado && articulo.publishedAt
              ? `Programado: se publicará el ${format(new Date(articulo.publishedAt), "d 'de' MMMM 'a las' HH:mm", { locale: es })}. Solo lo ves tú, porque has iniciado sesión como administrador.`
              : "Borrador: solo lo ves tú, porque has iniciado sesión como administrador."}
        </p>
      )}

      {faltaIngles && (
        <p
          role="status"
          lang="en"
          className="mb-6 border border-azul bg-azul/10 px-4 py-2 text-sm"
        >
          This article isn't available in English yet. You are reading the Spanish original.
        </p>
      )}

      <article lang={ingles ? "en" : "es"}>
        <header className="mx-auto max-w-3xl">
          {articulo.category && <EtiquetaCategoria slug={articulo.category} />}
          <h1 className="mt-4 font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
            {articulo.title}
          </h1>
          {articulo.excerpt && (
            <p className="mt-4 font-serif text-xl text-muted-foreground">{articulo.excerpt}</p>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            {ingles ? "By" : "Por"} <span className="font-bold text-foreground">{articulo.author}</span> ·{" "}
            <time dateTime={fechaMostrada}>{textoFecha}</time>
          </p>
        </header>

        {articulo.image && (
          <figure className="my-8">
            <Portada
              origen={articulo.image}
              alt={articulo.imageAlt}
              focoX={articulo.imageFocusX}
              focoY={articulo.imageFocusY}
              variante="hero"
            />
            {tieneCreditoPortada && (
              <figcaption className="mt-2 text-sm text-muted-foreground">
                <Credito
                  texto={articulo.imageCredit}
                  url={articulo.imageCreditUrl}
                  plataforma={articulo.imageCreditPlatform}
                  etiqueta={ingles ? "Photo:" : "Foto:"}
                />
              </figcaption>
            )}
          </figure>
        )}

        <div className="mx-auto max-w-3xl">
          <CuerpoArticulo bloques={articulo.content} idioma={ingles ? "en" : "es"} />
          {vistaPrevia ? (
            <VistaPreviaVotacionArticulo />
          ) : (
            articulo.status === "published" &&
            !esProgramado && <VotacionArticulo key={articulo.slug} slug={articulo.slug} />
          )}

          <div className="mt-6 border-t border-border pt-6">
            <BotonesCompartir
              titulo={articulo.title}
              url={vistaPrevia ? `${window.location.origin}/articulo/${articulo.slug}` : undefined}
            />
          </div>
        </div>
      </article>

      {/* Con «key», cada artículo hace su propio sorteo al abrirse */}
      <ArticulosRelacionados
        key={original.id}
        idActual={original.id}
        slugActual={original.slug}
        todos={todos}
      />
    </main>
  )
}