import { useState } from "react"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import type { ResumenArticulo } from "@/tipos/articulo"
import TarjetaArticulo from "./TarjetaArticulo"

// Cuántos artículos se sugieren al final de cada artículo
const CANTIDAD_RELACIONADOS = 3

// Un número que depende del texto: el mismo texto da siempre el mismo número
function huella(texto: string): number {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

interface Propiedades {
  idActual: string
  slugActual: string
  todos: ResumenArticulo[] // artículos publicados
}

export default function ArticulosRelacionados({ idActual, slugActual, todos }: Propiedades) {
  const { lang: idioma } = useIdioma()
  const ingles = idioma === "en"

  // El sorteo se hace una vez, al abrir el artículo. Así no cambia si la página se vuelve a pintar.
  const [semilla] = useState(() => String(Math.random()))

  // Nunca se sugiere el propio artículo: se compara por identificador y por dirección
  const candidatos = todos.filter((a) => a.id !== idActual && a.slug !== slugActual)
  const elegidos = [...candidatos]
    .sort((a, b) => huella(semilla + a.slug) - huella(semilla + b.slug))
    .slice(0, CANTIDAD_RELACIONADOS)

  return (
    <section aria-label={ingles ? "More articles" : "Más artículos"} className="mt-16">
      <h2 className="font-display text-3xl font-bold italic uppercase">
        {ingles ? (
          <>
            Keep <span className="text-azul">reading</span>
          </>
        ) : (
          <>
            Sigue <span className="text-azul">leyendo</span>
          </>
        )}
      </h2>
      {elegidos.length > 0 ? (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {elegidos.map((a) => (
            <TarjetaArticulo key={a.slug} articulo={a} />
          ))}
        </div>
      ) : (
        <p className="mt-4 font-serif text-muted-foreground">
          {ingles
            ? "There are no more published articles yet. Come back soon."
            : "Todavía no hay más artículos publicados. Vuelve pronto."}
        </p>
      )}
    </section>
  )
}