import { isUuid, normalizeLineup, type LineupData } from "@/lib/lineup"
import { supabase } from "@/lib/supabase"
import { safeExternalUrl } from "@/lib/url"

export interface LineupTeam {
  id: string
  name: string
  primary: string
  crest: string
  coachName: string
  coachPhoto: string
}

export interface RosterPlayer {
  id: string
  name: string
  number: string
  photo: string
}

export interface SavedLineup {
  id: string
  name: string
  lineup: LineupData
  updatedAt: string
}

function db() {
  if (!supabase) throw new Error("Supabase no está configurado.")
  return supabase
}

const rows = (data: unknown) => (Array.isArray(data) ? (data as Record<string, unknown>[]) : [])
const str = (v: unknown) => (typeof v === "string" ? v : "")
const COLOR = /^#[0-9a-fA-F]{6}$/

export function storeErrorMessage(e: unknown): string {
  if (typeof e === "object" && e !== null) {
    const err = e as { code?: string; message?: string }
    if (err.code === "23505") return "Ya existe uno con ese nombre."
    if (err.code === "42P01") return "Faltan las tablas de las alineaciones: ejecuta el SQL de este paso."
    if (err.message) return err.message
  }
  return "Ha ocurrido un error. Inténtalo de nuevo."
}

// ---------- Equipos ----------

export async function fetchTeams(): Promise<LineupTeam[]> {
  const { data, error } = await db()
    .from("lineup_teams")
    .select("id,name,primary_color,crest_url,coach_name,coach_photo_url")
    .order("name")
  if (error) throw error

  return rows(data).flatMap((r) =>
    isUuid(r.id)
      ? [
          {
            id: r.id,
            name: str(r.name),
            primary: COLOR.test(str(r.primary_color)) ? str(r.primary_color) : "#0a84ff",
            crest: safeExternalUrl(r.crest_url) ?? "",
            coachName: str(r.coach_name),
            coachPhoto: safeExternalUrl(r.coach_photo_url) ?? "",
          },
        ]
      : []
  )
}

// Crea el equipo, o actualiza el que ya existe si se pasa su identificador
export async function saveTeam(team: Omit<LineupTeam, "id">, id: string | null): Promise<string> {
  const row = {
    name: team.name.trim().slice(0, 40),
    primary_color: COLOR.test(team.primary) ? team.primary : "#0a84ff",
    crest_url: safeExternalUrl(team.crest),
    coach_name: team.coachName.trim().slice(0, 40),
    coach_photo_url: safeExternalUrl(team.coachPhoto),
    updated_at: new Date().toISOString(),
  }

  if (id) {
    const { error } = await db().from("lineup_teams").update(row).eq("id", id)
    if (error) throw error
    return id
  }

  const { data, error } = await db().from("lineup_teams").insert(row).select("id").single()
  if (error) throw error
  const newId = (data as { id?: unknown } | null)?.id
  if (!isUuid(newId)) throw new Error("No se ha podido guardar el equipo.")
  return newId
}

export async function deleteTeam(id: string): Promise<void> {
  const { error } = await db().from("lineup_teams").delete().eq("id", id)
  if (error) throw error
}

// ---------- Plantilla ----------

export async function fetchRoster(teamId: string): Promise<RosterPlayer[]> {
  const { data, error } = await db()
    .from("lineup_players")
    .select("id,name,number,photo_url")
    .eq("team_id", teamId)
  if (error) throw error

  return rows(data)
    .flatMap((r) =>
      isUuid(r.id)
        ? [{ id: r.id, name: str(r.name), number: str(r.number), photo: safeExternalUrl(r.photo_url) ?? "" }]
        : []
    )
    .sort(
      (a, b) =>
        (Number(a.number) || 999) - (Number(b.number) || 999) || a.name.localeCompare(b.name, "es")
    )
}

// Si ya hay un jugador con ese nombre en la plantilla, se actualiza (dorsal y foto)
export async function saveRosterPlayer(
  teamId: string,
  player: { name: string; number: string; photo: string }
): Promise<void> {
  const { error } = await db()
    .from("lineup_players")
    .upsert(
      {
        team_id: teamId,
        name: player.name.trim().slice(0, 40),
        number: player.number.replace(/\D/g, "").slice(0, 2),
        photo_url: safeExternalUrl(player.photo),
      },
      { onConflict: "team_id,name" }
    )
  if (error) throw error
}

export async function deleteRosterPlayer(id: string): Promise<void> {
  const { error } = await db().from("lineup_players").delete().eq("id", id)
  if (error) throw error
}

// ---------- Alineaciones guardadas ----------

export async function fetchSavedLineups(): Promise<SavedLineup[]> {
  const { data, error } = await db()
    .from("saved_lineups")
    .select("id,name,data,updated_at")
    .order("updated_at", { ascending: false })
  if (error) throw error

  return rows(data).flatMap((r) => {
    const lineup = normalizeLineup(r.data)
    return isUuid(r.id) && lineup
      ? [{ id: r.id, name: str(r.name), lineup, updatedAt: str(r.updated_at) }]
      : []
  })
}

export async function createSavedLineup(name: string, lineup: LineupData): Promise<string> {
  const { data, error } = await db()
    .from("saved_lineups")
    .insert({ name: name.trim().slice(0, 80), data: lineup })
    .select("id")
    .single()
  if (error) throw error
  const id = (data as { id?: unknown } | null)?.id
  if (!isUuid(id)) throw new Error("No se ha podido guardar la alineación.")
  return id
}

export async function updateSavedLineup(id: string, name: string, lineup: LineupData): Promise<void> {
  const { error } = await db()
    .from("saved_lineups")
    .update({ name: name.trim().slice(0, 80), data: lineup, updated_at: new Date().toISOString() })
    .eq("id", id)
  if (error) throw error
}

export async function deleteSavedLineup(id: string): Promise<void> {
  const { error } = await db().from("saved_lineups").delete().eq("id", id)
  if (error) throw error
}