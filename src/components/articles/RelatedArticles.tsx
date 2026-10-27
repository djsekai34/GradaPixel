import { useState } from "react"
import { useLanguage } from "@/components/language/language-context"
import type { ArticleSummary } from "@/types/article"
import ArticleCard from "./articleCard"

// Cuántos artículos se sugieren al final de cada artículo
const RELATED_COUNT = 3

// Un número que depende del texto: el mismo texto da siempre el mismo número
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

interface Props {
  currentId: string
  currentSlug: string
  all: ArticleSummary[] // artículos publicados
}

export default function RelatedArticles({ currentId, currentSlug, all }: Props) {
  const { lang } = useLanguage()
  const english = lang === "en"

  // El sorteo se hace una vez, al abrir el artículo. Así no cambia si la página se vuelve a pintar.
  const [seed] = useState(() => String(Math.random()))

  // Nunca se sugiere el propio artículo: se compara por identificador y por dirección
  const candidates = all.filter((a) => a.id !== currentId && a.slug !== currentSlug)
  const picks = [...candidates]
    .sort((a, b) => hash(seed + a.slug) - hash(seed + b.slug))
    .slice(0, RELATED_COUNT)

  return (
    <section aria-label={english ? "More articles" : "Más artículos"} className="mt-16">
      <h2 className="font-display text-3xl font-bold italic uppercase">
        {english ? (
          <>
            Keep <span className="text-azul">reading</span>
          </>
        ) : (
          <>
            Sigue <span className="text-azul">leyendo</span>
          </>
        )}
      </h2>
      {picks.length > 0 ? (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {picks.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      ) : (
        <p className="mt-4 font-serif text-muted-foreground">
          {english
            ? "There are no more published articles yet. Come back soon."
            : "Todavía no hay más artículos publicados. Vuelve pronto."}
        </p>
      )}
    </section>
  )
}