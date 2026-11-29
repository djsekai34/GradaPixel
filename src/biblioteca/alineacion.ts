
import { urlExternoSeguro } from "@/biblioteca/url"

export const FORMACIONES = [
  "4-3-3",
  "4-4-2",
  "4-2-3-1",
  "3-5-2",
  "3-4-3",
  "5-3-2",
  "4-1-4-1",
  "4-5-1",
] as const

export type IdFormacion = (typeof FORMACIONES)[number]
export type FormatoAlineacion = "portrait" | "square"
export type TemaAlineacion = "dark" | "light"

export interface JugadorAlineacion {
  name: string
  number: string
  photo: string // dirección https de la foto ("" = sin foto)
  zoom?: number // acercar la cara (1 = sin ajuste, hasta 3)
  fx?: number // hacia dónde se mueve la vista, de 0 a 100
  fy?: number
}

export interface DatosAlineacion {
  title: string
  subtitle: string
  team: string
  coach: string
  credit: string
  formation: IdFormacion
  format: FormatoAlineacion
  theme: TemaAlineacion // estilo de la imagen descargada (en los artículos sigue el modo de la web)
  primary: string // color del equipo, en formato #rrggbb
  crest: string // escudo ("" = sin escudo)
  coachPhoto: string // foto del entrenador ("" = sin foto)
  teamId: string // equipo guardado del que sale la plantilla ("" = ninguno)
  players: JugadorAlineacion[] // siempre 11, en el orden de la formación (portero primero)
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const esUuid = (v: unknown): v is string =>
  typeof v === "string" && UUID.test(v)

export const LIENZO_W = 1080

export const altoLienzo = (formato: FormatoAlineacion) =>
  formato === "portrait" ? 1350 : 1080

export const MAXIMO_ZOOM = 3

const limitarNum = (v: number, minimo: number, maximo: number) =>
  Math.min(maximo, Math.max(minimo, v))

// Cómo se acerca y se mueve la foto dentro del círculo
// (sirve para la pantalla y para la imagen descargada)
export function estiloEncuadre(
  p: JugadorAlineacion,
): { transform?: string; transformOrigin?: string } {
  const zoom = p.zoom && p.zoom > 1 ? Math.min(MAXIMO_ZOOM, p.zoom) : 1

  if (zoom === 1) return {}

  // La vista no se sale de la foto: así nunca quedan huecos
  const minimo = 50 / zoom
  const x = limitarNum(p.fx ?? 50, minimo, 100 - minimo)
  const y = limitarNum(p.fy ?? 25, minimo, 100 - minimo)

  return {
    transform: `translate(${50 - x}%, ${50 - y}%) scale(${zoom})`,
    transformOrigin: `${x}% ${y}%`,
  }
}

export function esFormacion(valor: unknown): valor is IdFormacion {
  return (
    typeof valor === "string" &&
    (FORMACIONES as readonly string[]).includes(valor)
  )
}

export function alineacionVacia(): DatosAlineacion {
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

export function esAlineacionVacia(l: DatosAlineacion): boolean {
  return l.team.trim() === "" && l.players.every((p) => p.name.trim() === "")
}

export interface Puesto {
  x: number // % del ancho del campo
  y: number // % del alto del campo
  role: string
}

// Coloca a los 11 jugadores según la formación: portero abajo y delanteros arriba
export function disposicionPuestos(formacion: IdFormacion): Puesto[] {
  const lineas = [1, ...formacion.split("-").map(Number)]
  const ultimo = lineas.length - 1
  const puestos: Puesto[] = []

  lineas.forEach((conteo, fila) => {
    const y = 88 - fila * (74 / ultimo)

    const rol =
      fila === 0
        ? "Portero"
        : fila === 1
          ? "Defensa"
          : fila === ultimo
            ? "Delantero"
            : "Centrocampista"

    for (let j = 0; j < conteo; j++) {
      puestos.push({
        x: ((j + 1) / (conteo + 1)) * 100,
        y,
        role: rol,
      })
    }
  })

  return puestos
}

export function resumenAlineacion(
  l: DatosAlineacion,
  idioma: "es" | "en" = "es",
): string {
  const ninguno = idioma === "en" ? "unnamed" : "sin nombre"
  const nombres = l.players.map((p) => p.name.trim() || ninguno).join(", ")

  return idioma === "en"
    ? `Lineup of ${l.team.trim() || "a team"} in ${l.formation}: ${nombres}.`
    : `Alineación de ${l.team.trim() || "un equipo"} en ${l.formation}: ${nombres}.`
}

// Todo lo que viene de fuera (base de datos o borrador guardado)
// se revisa antes de usarse
export function normalizarAlineacion(bruto: unknown): DatosAlineacion | null {
  if (typeof bruto !== "object" || bruto === null) return null

  const o = bruto as Record<string, unknown>

  const cadena = (v: unknown, maximo: number) =>
    typeof v === "string" ? v.trim().slice(0, maximo) : ""

  const lista = Array.isArray(o.players) ? (o.players as unknown[]) : []

  const jugadores: JugadorAlineacion[] = Array.from({ length: 11 }, (_, i) => {
    const elemento = lista[i]

    const p = (
      typeof elemento === "object" && elemento !== null ? elemento : {}
    ) as Record<string, unknown>

    const zoom =
      typeof p.zoom === "number" && Number.isFinite(p.zoom)
        ? limitarNum(p.zoom, 1, MAXIMO_ZOOM)
        : 1

    const pct = (v: unknown, alternativa: number) =>
      typeof v === "number" && Number.isFinite(v)
        ? limitarNum(v, 0, 100)
        : alternativa

    return {
      name: cadena(p.name, 40),
      number: cadena(p.number, 3).replace(/\D/g, ""),
      photo: urlExternoSeguro(p.photo) ?? "",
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
    title: cadena(o.title, 60),
    subtitle: cadena(o.subtitle, 80),
    team: cadena(o.team, 40),
    coach: cadena(o.coach, 40),
    credit: cadena(o.credit, 80),
    formation: esFormacion(o.formation) ? o.formation : "4-3-3",
    format: o.format === "square" ? "square" : "portrait",
    theme: o.theme === "light" ? "light" : "dark",
    primary:
      typeof o.primary === "string" && /^#[0-9a-fA-F]{6}$/.test(o.primary)
        ? o.primary
        : "#0a84ff",
    crest: urlExternoSeguro(o.crest) ?? "",
    coachPhoto: urlExternoSeguro(o.coachPhoto) ?? "",
    teamId: esUuid(o.teamId) ? o.teamId : "",
    players: jugadores,
  }
}
