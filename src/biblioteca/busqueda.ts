import Fuse from "fuse.js"
import type { Categoria } from "@/biblioteca/categorias"
import type { TraduccionResumen } from "@/biblioteca/traducciones"
import type { ResumenArticulo } from "@/tipos/articulo"

// Sin tildes ni mayúsculas: «Barça» se encuentra escribiendo «barca»
export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

interface RegistroBusqueda {
  article: ResumenArticulo
  title: string
  titleEn: string
  excerpt: string
  excerptEn: string
  category: string
  author: string
}

export type IndiceBusqueda = Fuse<RegistroBusqueda>

export function construirIndice(
  articulos: ResumenArticulo[],
  categorias: Categoria[],
  traducciones?: Map<string, TraduccionResumen>
): IndiceBusqueda {
  const nombres = new Map(categorias.map((c) => [c.slug, c.name]))

  const registros: RegistroBusqueda[] = articulos.map((a) => {
    const tr = traducciones?.get(a.id)
    return {
      article: a,
      title: normalizar(a.title),
      titleEn: normalizar(tr?.title ?? ""),
      excerpt: normalizar(a.excerpt),
      excerptEn: normalizar(tr?.excerpt ?? ""),
      category: normalizar(nombres.get(a.category) ?? ""),
      author: normalizar(a.author),
    }
  })

  return new Fuse(registros, {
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

export function ejecutarBusqueda(indice: IndiceBusqueda, consulta: string, limite = 8): ResumenArticulo[] {
  const q = normalizar(consulta).trim()
  if (q.length < 2) return []
  return indice.search(q, { limit: limite }).map((r) => r.item.article)
}

// Dónde aparecen en el texto las palabras buscadas (para resaltarlas). Ignora tildes y mayúsculas.
export function buscarRangos(texto: string, consulta: string): [number, number][] {
  const tokens = normalizar(consulta)
    .split(/\s+/)
    .filter((t) => t.length >= 2)
  if (tokens.length === 0) return []

  // Texto normalizado, apuntando de qué carácter original viene cada letra
  let normalizado = ""
  const posicionesOriginales: number[] = []
  for (let i = 0; i < texto.length; i++) {
    const trozo = normalizar(texto[i])
    for (let k = 0; k < trozo.length; k++) {
      normalizado += trozo[k]
      posicionesOriginales.push(i)
    }
  }

  const encontrado: [number, number][] = []
  for (const token of tokens) {
    let desde = 0
    while (desde < normalizado.length) {
      const at = normalizado.indexOf(token, desde)
      if (at === -1) break
      encontrado.push([posicionesOriginales[at], posicionesOriginales[at + token.length - 1] + 1])
      desde = at + token.length
    }
  }

  // Une los trozos que se solapan
  encontrado.sort((a, b) => a[0] - b[0])
  const unido: [number, number][] = []
  for (const r of encontrado) {
    const ultimo = unido[unido.length - 1]
    if (ultimo && r[0] <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], r[1])
    else unido.push([r[0], r[1]])
  }
  return unido
}