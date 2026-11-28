import { esUuid, normalizarAlineacion, type DatosAlineacion } from "@/biblioteca/alineacion"
import { supabase } from "@/biblioteca/supabase"
import { urlExternoSeguro } from "@/biblioteca/url"

export interface EquipoAlineacion {
  id: string
  name: string
  primary: string
  crest: string
  coachName: string
  coachPhoto: string
}

export interface JugadorPlantilla {
  id: string
  name: string
  number: string
  photo: string
}

export interface AlineacionGuardada {
  id: string
  name: string
  lineup: DatosAlineacion
  updatedAt: string
}

function db() {
  if (!supabase) throw new Error("Supabase no está configurado.")
  return supabase
}

const filas = (datos: unknown) => (Array.isArray(datos) ? (datos as Record<string, unknown>[]) : [])
const cadena = (v: unknown) => (typeof v === "string" ? v : "")
const COLOR = /^#[0-9a-fA-F]{6}$/

export function mensajeErrorAlmacen(e: unknown): string {
  if (typeof e === "object" && e !== null) {
    const fallo = e as { code?: string; message?: string }
    if (fallo.code === "23505") return "Ya existe uno con ese nombre."
    if (fallo.code === "42P01") return "Faltan las tablas de las alineaciones: ejecuta el SQL de este paso."
    if (fallo.message) return fallo.message
  }
  return "Ha ocurrido un error. Inténtalo de nuevo."
}

// ---------- Equipos ----------

export async function obtenerEquipos(): Promise<EquipoAlineacion[]> {
  const { data: datos, error } = await db()
    .from("lineup_teams")
    .select("id,name,primary_color,crest_url,coach_name,coach_photo_url")
    .order("name")
  if (error) throw error

  return filas(datos).flatMap((r) =>
    esUuid(r.id)
      ? [
          {
            id: r.id,
            name: cadena(r.name),
            primary: COLOR.test(cadena(r.primary_color)) ? cadena(r.primary_color) : "#0a84ff",
            crest: urlExternoSeguro(r.crest_url) ?? "",
            coachName: cadena(r.coach_name),
            coachPhoto: urlExternoSeguro(r.coach_photo_url) ?? "",
          },
        ]
      : []
  )
}

// Crea el equipo, o actualiza el que ya existe si se pasa su identificador
export async function guardarEquipo(equipo: Omit<EquipoAlineacion, "id">, id: string | null): Promise<string> {
  const fila = {
    name: equipo.name.trim().slice(0, 40),
    primary_color: COLOR.test(equipo.primary) ? equipo.primary : "#0a84ff",
    crest_url: urlExternoSeguro(equipo.crest),
    coach_name: equipo.coachName.trim().slice(0, 40),
    coach_photo_url: urlExternoSeguro(equipo.coachPhoto),
    updated_at: new Date().toISOString(),
  }

  if (id) {
    const { error } = await db().from("lineup_teams").update(fila).eq("id", id)
    if (error) throw error
    return id
  }

  const { data: datos, error } = await db().from("lineup_teams").insert(fila).select("id").single()
  if (error) throw error
  const idNuevo = (datos as { id?: unknown } | null)?.id
  if (!esUuid(idNuevo)) throw new Error("No se ha podido guardar el equipo.")
  return idNuevo
}

export async function borrarEquipo(id: string): Promise<void> {
  const { error } = await db().from("lineup_teams").delete().eq("id", id)
  if (error) throw error
}

// ---------- Plantilla ----------

export async function obtenerPlantilla(idEquipo: string): Promise<JugadorPlantilla[]> {
  const { data: datos, error } = await db()
    .from("lineup_players")
    .select("id,name,number,photo_url")
    .eq("team_id", idEquipo)
  if (error) throw error

  return filas(datos)
    .flatMap((r) =>
      esUuid(r.id)
        ? [{ id: r.id, name: cadena(r.name), number: cadena(r.number), photo: urlExternoSeguro(r.photo_url) ?? "" }]
        : []
    )
    .sort(
      (a, b) =>
        (Number(a.number) || 999) - (Number(b.number) || 999) || a.name.localeCompare(b.name, "es")
    )
}

// Si ya hay un jugador con ese nombre en la plantilla, se actualiza (dorsal y foto)
export async function guardarJugadorPlantilla(
  idEquipo: string,
  jugador: { name: string; number: string; photo: string }
): Promise<void> {
  const { error } = await db()
    .from("lineup_players")
    .upsert(
      {
        team_id: idEquipo,
        name: jugador.name.trim().slice(0, 40),
        number: jugador.number.replace(/\D/g, "").slice(0, 2),
        photo_url: urlExternoSeguro(jugador.photo),
      },
      { onConflict: "team_id,name" }
    )
  if (error) throw error
}

export async function borrarJugadorPlantilla(id: string): Promise<void> {
  const { error } = await db().from("lineup_players").delete().eq("id", id)
  if (error) throw error
}

// ---------- Alineaciones guardadas ----------

export async function obtenerAlineacionesGuardadas(): Promise<AlineacionGuardada[]> {
  const { data: datos, error } = await db()
    .from("saved_lineups")
    .select("id,name,data,updated_at")
    .order("updated_at", { ascending: false })
  if (error) throw error

  return filas(datos).flatMap((r) => {
    const alineacion = normalizarAlineacion(r.data)
    return esUuid(r.id) && alineacion
      ? [{ id: r.id, name: cadena(r.name), lineup: alineacion, updatedAt: cadena(r.updated_at) }]
      : []
  })
}

export async function crearAlineacionGuardada(nombre: string, alineacion: DatosAlineacion): Promise<string> {
  const { data: datos, error } = await db()
    .from("saved_lineups")
    .insert({ name: nombre.trim().slice(0, 80), data: alineacion })
    .select("id")
    .single()
  if (error) throw error
  const id = (datos as { id?: unknown } | null)?.id
  if (!esUuid(id)) throw new Error("No se ha podido guardar la alineación.")
  return id
}

export async function actualizarAlineacionGuardada(id: string, nombre: string, alineacion: DatosAlineacion): Promise<void> {
  const { error } = await db()
    .from("saved_lineups")
    .update({ name: nombre.trim().slice(0, 80), data: alineacion, updated_at: new Date().toISOString() })
    .eq("id", id)
  if (error) throw error
}

export async function borrarAlineacionGuardada(id: string): Promise<void> {
  const { error } = await db().from("saved_lineups").delete().eq("id", id)
  if (error) throw error
}