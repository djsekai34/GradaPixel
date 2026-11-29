import type { BloqueContenido } from "@/tipos/articulo"
import CuerpoArticulo from "@/componentes/articulos/CuerpoArticulo"
import EtiquetaCategoria from "@/componentes/articulos/EtiquetaCategoria"
import Portada from "@/componentes/articulos/Portada"
import { urlSeguro, ID_YOUTUBE } from "@/biblioteca/url"
import { limpiar, esTextoVacio, type BloqueEditor } from "./bloques"

interface DatosVistaPrevia {
  title: string
  excerpt: string
  category: string
  author: string
  image: string
  imageAlt: string
  imageCredit: string
  focusX: number
  focusY: number
}

// Se enseña solo lo que ya es válido, como hará la web pública
function aBloquesVistaPrevia(bloques: BloqueEditor[]): BloqueContenido[] {
  return bloques
    .filter((b) => !esTextoVacio(b))
    .map(limpiar)
    .filter((b) => {
      if (b.type === "image" || b.type === "upload-video") return urlSeguro(b.src) !== null
      if (b.type === "video") return ID_YOUTUBE.test(b.youtubeId)
      return true
    })
}

export default function VistaPreviaArticulo({ datos, bloques }: { datos: DatosVistaPrevia; bloques: BloqueEditor[] }) {
  const portada = urlSeguro(datos.image)

  return (
    <section aria-label="Vista previa" className="border border-azul p-4 md:p-8">
      <p role="note" className="mb-6 border border-azul bg-azul/10 px-4 py-2 text-sm">
        Vista previa de lo que estás escribiendo, aunque todavía no lo hayas guardado. Los vídeos de
        YouTube piden permiso al lector antes de cargarse: pulsa «Cargar este vídeo» para verlos.
      </p>

      <article>
        <header className="mx-auto max-w-3xl">
          {datos.category && <EtiquetaCategoria slug={datos.category} />}
          <h1 className="mt-4 font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
            {datos.title.trim() || "Sin título"}
          </h1>
          {datos.excerpt.trim() && (
            <p className="mt-4 font-serif text-xl text-muted-foreground">{datos.excerpt}</p>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            Por <span className="font-bold text-foreground">{datos.author.trim() || "Redacción"}</span>
          </p>
        </header>

        {portada && (
          <figure className="my-8">
            <Portada
              origen={portada}
              alt={datos.imageAlt}
              focoX={datos.focusX}
              focoY={datos.focusY}
              variante="hero"
            />
            {datos.imageCredit.trim() && (
              <figcaption className="mt-2 text-sm text-muted-foreground">{datos.imageCredit}</figcaption>
            )}
          </figure>
        )}

        <div className="mx-auto max-w-3xl">
          <CuerpoArticulo bloques={aBloquesVistaPrevia(bloques)} />
        </div>
      </article>
    </section>
  )
}