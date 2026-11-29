import {
  COLOR_PREDETERMINADO,
  esColorHex,
  normalizarParrilla,
  type DatosParrilla,
} from "@/biblioteca/parrilla"
import { esUuid } from "@/biblioteca/alineacion"
import { supabase } from "@/biblioteca/supabase"
import { urlExternoSeguro } from "@/biblioteca/url"

export interface PilotoPlantilla {
  id: string
  name: string
  number: string
  team: string
  color: string
  photo: string
}

export interface ParrillaGuardada {
  id: string
  name: string
  grid: DatosParrilla
  updatedAt: string
}

function db() {
  if (!supabase) throw new Error("Supabase no está configurado.")
  return supabase
}

const filas = (datos: unknown) => (Array.isArray(datos) ? (datos as Record<string, unknown>[]) : [])
const cadena = (v: unknown) => (typeof v === "string" ? v : "")

export function mensajeErrorParrilla(e: unknown): string {
  if (typeof e === "object" && e !== null) {
    const fallo = e as { code?: string; message?: string }
    if (fallo.code === "23505") return "Ya existe uno con ese nombre."
    if (fallo.code === "42P01") return "Faltan las tablas de las parrillas: ejecuta el SQL de este paso."
    if (fallo.message) return fallo.message
  }
  return "Ha ocurrido un error. Inténtalo de nuevo."
}

// Por equipo y, dentro de cada equipo, por número
export function ordenarPilotos(lista: PilotoPlantilla[]): PilotoPlantilla[] {
  return [...lista].sort(
    (a, b) =>
      a.team.localeCompare(b.team, "es") ||
      (Number(a.number) || 999) - (Number(b.number) || 999) ||
      a.name.localeCompare(b.name, "es")
  )
}

// ---------- Plantilla de pilotos ----------

export async function obtenerPilotos(): Promise<PilotoPlantilla[]> {
  const { data: datos, error } = await db()
    .from("f1_drivers")
    .select("id,name,number,team,color,photo_url")
    .order("name")
  if (error) throw error

  return filas(datos).flatMap((r) =>
    esUuid(r.id)
      ? [
          {
            id: r.id,
            name: cadena(r.name),
            number: cadena(r.number),
            team: cadena(r.team),
            color: esColorHex(r.color) ? r.color : COLOR_PREDETERMINADO,
            photo: urlExternoSeguro(r.photo_url) ?? "",
          },
        ]
      : []
  )
}

// Con identificador, se actualiza ese piloto; sin él, se crea o se actualiza el que tenga ese nombre
export async function guardarPiloto(d: Omit<PilotoPlantilla, "id">, id: string | null): Promise<void> {
  const fila = {
    name: d.name.trim().slice(0, 40),
    number: d.number.replace(/\D/g, "").slice(0, 2),
    team: d.team.trim().slice(0, 40),
    color: esColorHex(d.color) ? d.color : COLOR_PREDETERMINADO,
    photo_url: urlExternoSeguro(d.photo),
  }

  if (id) {
    const { error } = await db().from("f1_drivers").update(fila).eq("id", id)
    if (error) throw error
    return
  }
  const { error } = await db().from("f1_drivers").upsert(fila, { onConflict: "name" })
  if (error) throw error
}

export async function borrarPiloto(id: string): Promise<void> {
  const { error } = await db().from("f1_drivers").delete().eq("id", id)
  if (error) throw error
}

// ---------- Parrillas guardadas ----------

export async function obtenerParrillasGuardadas(): Promise<ParrillaGuardada[]> {
  const { data: datos, error } = await db()
    .from("saved_grids")
    .select("id,name,data,updated_at")
    .order("updated_at", { ascending: false })
  if (error) throw error

  return filas(datos).flatMap((r) => {
    const parrilla = normalizarParrilla(r.data)
    return esUuid(r.id) && parrilla ? [{ id: r.id, name: cadena(r.name), grid: parrilla, updatedAt: cadena(r.updated_at) }] : []
  })
}

export async function crearParrillaGuardada(nombre: string, parrilla: DatosParrilla): Promise<string> {
  const { data: datos, error } = await db()
    .from("saved_grids")
    .insert({ name: nombre.trim().slice(0, 80), data: parrilla })
    .select("id")
    .single()
  if (error) throw error
  const id = (datos as { id?: unknown } | null)?.id
  if (!esUuid(id)) throw new Error("No se ha podido guardar la parrilla.")
  return id
}

export async function actualizarParrillaGuardada(id: string, nombre: string, parrilla: DatosParrilla): Promise<void> {
  const { error } = await db()
    .from("saved_grids")
    .update({ name: nombre.trim().slice(0, 80), data: parrilla, updated_at: new Date().toISOString() })
    .eq("id", id)
  if (error) throw error
}

export async function borrarParrillaGuardada(id: string): Promise<void> {
  const { error } = await db().from("saved_grids").delete().eq("id", id)
  if (error) throw error
}