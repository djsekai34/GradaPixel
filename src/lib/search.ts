import Fuse from "fuse.js"
import type { Category } from "@/lib/categories"
import type { SummaryTranslation } from "@/lib/translations"
import type { ArticleSummary } from "@/types/article"

// Sin tildes ni mayúsculas: «Barça» se encuentra escribiendo «barca»
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

interface SearchRecord {
  article: ArticleSummary
  title: string
  titleEn: string
  excerpt: string
  excerptEn: string
  category: string
  author: string
}

export type SearchIndex = Fuse<SearchRecord>

export function buildIndex(
  articles: ArticleSummary[],
  categories: Category[],
  translations?: Map<string, SummaryTranslation>
): SearchIndex {
  const names = new Map(categories.map((c) => [c.slug, c.name]))

  const records: SearchRecord[] = articles.map((a) => {
    const tr = translations?.get(a.id)
    return {
      article: a,
      title: normalize(a.title),
      titleEn: normalize(tr?.title ?? ""),
      excerpt: normalize(a.excerpt),
      excerptEn: normalize(tr?.excerpt ?? ""),
      category: normalize(names.get(a.category) ?? ""),
      author: normalize(a.author),
    }
  })

  return new Fuse(records, {
    keys: [
      { name: "title", weight: 0.4 },
      { name: "titleEn", weight: 0.4 },
      { name: "excerpt", weight: 0.1 },
      { name: "excerptEn", weight: 0.1 },
      { name: "category", weight: 0.15 },
      { name: "author", weight: 0.1 },
    ],
    threshold: 0.35, // cuanto más bajo, menos tolera las erratas
    ignoreLocation: true,
    minMatchCharLength: 2,
  })
}

export function runSearch(index: SearchIndex, query: string, limit = 8): ArticleSummary[] {
  const q = normalize(query).trim()
  if (q.length < 2) return []
  return index.search(q, { limit }).map((r) => r.item.article)
}

// Dónde aparecen en el texto las palabras buscadas (para resaltarlas). Ignora tildes y mayúsculas.
export function findRanges(text: string, query: string): [number, number][] {
  const tokens = normalize(query)
    .split(/\s+/)
    .filter((t) => t.length >= 2)
  if (tokens.length === 0) return []

  // Texto normalizado, apuntando de qué carácter original viene cada letra
  let norm = ""
  const origin: number[] = []
  for (let i = 0; i < text.length; i++) {
    const piece = normalize(text[i])
    for (let k = 0; k < piece.length; k++) {
      norm += piece[k]
      origin.push(i)
    }
  }

  const found: [number, number][] = []
  for (const token of tokens) {
    let from = 0
    while (from < norm.length) {
      const at = norm.indexOf(token, from)
      if (at === -1) break
      found.push([origin[at], origin[at + token.length - 1] + 1])
      from = at + token.length
    }
  }

  // Une los trozos que se solapan
  found.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const r of found) {
    const last = merged[merged.length - 1]
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([r[0], r[1]])
  }
  return merged
}