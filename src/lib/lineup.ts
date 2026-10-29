
import { safeExternalUrl } from "@/lib/url"

export const FORMATIONS = [
  "4-3-3",
  "4-4-2",
  "4-2-3-1",
  "3-5-2",
  "3-4-3",
  "5-3-2",
  "4-1-4-1",
  "4-5-1",
] as const

export type FormationId = (typeof FORMATIONS)[number]
export type LineupFormat = "portrait" | "square"
export type LineupTheme = "dark" | "light"

export interface LineupPlayer {
  name: string
  number: string
  photo: string // dirección https de la foto ("" = sin foto)
  zoom?: number // acercar la cara (1 = sin ajuste, hasta 3)
  fx?: number // hacia dónde se mueve la vista, de 0 a 100
  fy?: number
}

export interface LineupData {
  title: string
  subtitle: string
  team: string
  coach: string
  credit: string
  formation: FormationId
  format: LineupFormat
  theme: LineupTheme // estilo de la imagen descargada (en los artículos sigue el modo de la web)
  primary: string // color del equipo, en formato #rrggbb
  crest: string // escudo ("" = sin escudo)
  coachPhoto: string // foto del entrenador ("" = sin foto)
  teamId: string // equipo guardado del que sale la plantilla ("" = ninguno)
  players: LineupPlayer[] // siempre 11, en el orden de la formación (portero primero)
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (v: unknown): v is string =>
  typeof v === "string" && UUID.test(v)

export const CANVAS_W = 1080

export const canvasHeight = (format: LineupFormat) =>
  format === "portrait" ? 1350 : 1080

export const ZOOM_MAX = 3

const clampNum = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v))

// Cómo se acerca y se mueve la foto dentro del círculo
// (sirve para la pantalla y para la imagen descargada)
export function framingStyle(
  p: LineupPlayer,
): { transform?: string; transformOrigin?: string } {
  const zoom = p.zoom && p.zoom > 1 ? Math.min(ZOOM_MAX, p.zoom) : 1

  if (zoom === 1) return {}

  // La vista no se sale de la foto: así nunca quedan huecos
  const min = 50 / zoom
  const x = clampNum(p.fx ?? 50, min, 100 - min)
  const y = clampNum(p.fy ?? 25, min, 100 - min)

  return {
    transform: `translate(${50 - x}%, ${50 - y}%) scale(${zoom})`,
    transformOrigin: `${x}% ${y}%`,
  }
}

export function isFormation(value: unknown): value is FormationId {
  return (
    typeof value === "string" &&
    (FORMATIONS as readonly string[]).includes(value)
  )
}

export function emptyLineup(): LineupData {
  return {
    title: "Alineación probable",
    subtitle: "",
    team: "",
    coach: "",
    credit: "",
    formation: "4-3-3",
    format: "portrait",
    theme: "dark",
    primary: "#0a84ff",
    crest: "",
    coachPhoto: "",
    teamId: "",
    players: Array.from({ length: 11 }, () => ({
      name: "",
      number: "",
      photo: "",
    })),
  }
}

export function isLineupEmpty(l: LineupData): boolean {
  return l.team.trim() === "" && l.players.every((p) => p.name.trim() === "")
}

export interface Slot {
  x: number // % del ancho del campo
  y: number // % del alto del campo
  role: string
}

// Coloca a los 11 jugadores según la formación: portero abajo y delanteros arriba
export function slotLayout(formation: FormationId): Slot[] {
  const lines = [1, ...formation.split("-").map(Number)]
  const last = lines.length - 1
  const slots: Slot[] = []

  lines.forEach((count, row) => {
    const y = 88 - row * (74 / last)

    const role =
      row === 0
        ? "Portero"
        : row === 1
          ? "Defensa"
          : row === last
            ? "Delantero"
            : "Centrocampista"

    for (let j = 0; j < count; j++) {
      slots.push({
        x: ((j + 1) / (count + 1)) * 100,
        y,
        role,
      })
    }
  })

  return slots
}

export function lineupSummary(
  l: LineupData,
  lang: "es" | "en" = "es",
): string {
  const none = lang === "en" ? "unnamed" : "sin nombre"
  const names = l.players.map((p) => p.name.trim() || none).join(", ")

  return lang === "en"
    ? `Lineup of ${l.team.trim() || "a team"} in ${l.formation}: ${names}.`
    : `Alineación de ${l.team.trim() || "un equipo"} en ${l.formation}: ${names}.`
}

// Todo lo que viene de fuera (base de datos o borrador guardado)
// se revisa antes de usarse
export function normalizeLineup(raw: unknown): LineupData | null {
  if (typeof raw !== "object" || raw === null) return null

  const o = raw as Record<string, unknown>

  const str = (v: unknown, max: number) =>
    typeof v === "string" ? v.trim().slice(0, max) : ""

  const list = Array.isArray(o.players) ? (o.players as unknown[]) : []

  const players: LineupPlayer[] = Array.from({ length: 11 }, (_, i) => {
    const item = list[i]

    const p = (
      typeof item === "object" && item !== null ? item : {}
    ) as Record<string, unknown>

    const zoom =
      typeof p.zoom === "number" && Number.isFinite(p.zoom)
        ? clampNum(p.zoom, 1, ZOOM_MAX)
        : 1

    const pct = (v: unknown, fallback: number) =>
      typeof v === "number" && Number.isFinite(v)
        ? clampNum(v, 0, 100)
        : fallback

    return {
      name: str(p.name, 40),
      number: str(p.number, 3).replace(/\D/g, ""),
      photo: safeExternalUrl(p.photo) ?? "",
      ...(zoom > 1.001
        ? {
            zoom: Math.round(zoom * 100) / 100,
            fx: pct(p.fx, 50),
            fy: pct(p.fy, 25),
          }
        : {}),
    }
  })

  return {
    title: str(o.title, 60),
    subtitle: str(o.subtitle, 80),
    team: str(o.team, 40),
    coach: str(o.coach, 40),
    credit: str(o.credit, 80),
    formation: isFormation(o.formation) ? o.formation : "4-3-3",
    format: o.format === "square" ? "square" : "portrait",
    theme: o.theme === "light" ? "light" : "dark",
    primary:
      typeof o.primary === "string" && /^#[0-9a-fA-F]{6}$/.test(o.primary)
        ? o.primary
        : "#0a84ff",
    crest: safeExternalUrl(o.crest) ?? "",
    coachPhoto: safeExternalUrl(o.coachPhoto) ?? "",
    teamId: isUuid(o.teamId) ? o.teamId : "",
    players,
  }
}
