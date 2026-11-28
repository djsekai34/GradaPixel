import { supabase } from "@/biblioteca/supabase"

export interface ResultadoValoracion {
  average: number
  votes: number
}

const CLAVE_VOTANTE = "gp-voter-id"
const claveVoto = (slug: string) => `gp-vote:${slug}`

function obtenerIdVotante(): string {
  try {
    let id = localStorage.getItem(CLAVE_VOTANTE)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(CLAVE_VOTANTE, id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

export function obtenerMiVoto(slug: string): number | null {
  try {
    const v = Number(localStorage.getItem(claveVoto(slug)))
    return Number.isInteger(v) && v >= 1 && v <= 5 ? v : null
  } catch {
    return null
  }
}

export function guardarMiVoto(slug: string, valor: number) {
  try {
    localStorage.setItem(claveVoto(slug), String(valor))
  } catch {
    // Si no se puede guardar, el voto ya está en el servidor
  }
}

type Fila = { avg_rating: number | string; vote_count: number | string }

function aResultado(datos: Fila[] | null): ResultadoValoracion {
  const fila = datos?.[0]
  return {
    average: Number(fila?.avg_rating ?? 0),
    votes: Number(fila?.vote_count ?? 0),
  }
}

export async function obtenerValoracion(slug: string): Promise<ResultadoValoracion> {
  if (!supabase) throw new Error("Valoraciones no configuradas")
  const { data: datos, error } = await supabase.rpc("get_article_rating", { p_slug: slug })
  if (error) throw error
  return aResultado(datos)
}

export async function voto(slug: string, valoracion: number): Promise<ResultadoValoracion> {
  if (!supabase) throw new Error("Valoraciones no configuradas")
  if (!Number.isInteger(valoracion) || valoracion < 1 || valoracion > 5) {
    throw new Error("Puntuación no válida")
  }
  const { data: datos, error } = await supabase.rpc("vote_article", {
    p_slug: slug,
    p_voter: obtenerIdVotante(),
    p_rating: valoracion,
  })
  if (error) throw error
  return aResultado(datos)
}