import { MAXIMO_ZOOM } from "@/biblioteca/alineacion"
import { urlExternoSeguro } from "@/biblioteca/url"

export type FormatoParrilla = "portrait" | "square"
export type TemaParrilla = "dark" | "light"

export interface PilotoParrilla {
  name: string
  number: string
  team: string
  color: string // color del equipo, en formato #rrggbb
  photo: string // dirección https de la foto ("" = sin foto)
  time: string // tiempo o diferencia, opcional
  zoom?: number // acercar la cara (1 = sin ajuste, hasta 3)
  fx?: number
  fy?: number
}

export interface DatosParrilla {
  title: string
  subtitle: string
  credit: string
  format: FormatoParrilla
  theme: TemaParrilla // estilo de la imagen descargada (en los artículos sigue el modo de la web)
  drivers: PilotoParrilla[] // en orden de salida: el primero es la pole
}

export const PARRILLA_W = 1080
export const altoParrilla = (formato: FormatoParrilla) => (formato === "portrait" ? 1350 : 1080)

export const MINIMO_PARRILLA = 2
export const MAXIMO_PARRILLA = 24
export const PREDETERMINADO_PARRILLA = 22
export const COLOR_PREDETERMINADO = "#0a84ff"

const HEX = /^#[0-9a-fA-F]{6}$/
export const esColorHex = (v: unknown): v is string => typeof v === "string" && HEX.test(v)

const limitarNum = (v: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, v))

// Negro o blanco, según cuál se lea mejor sobre ese color
export function legibleSobre(hex: string): "#000000" | "#ffffff" {
  if (!esColorHex(hex)) return "#ffffff"
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#000000" : "#ffffff"
}

export function pilotoVacio(): PilotoParrilla {
  return { name: "", number: "", team: "", color: COLOR_PREDETERMINADO, photo: "", time: "" }
}

export function parrillaVacia(): DatosParrilla {
  return {
    title: "Parrilla de salida",
    subtitle: "",
    credit: "",
    format: "portrait",
    theme: "dark",
    drivers: Array.from({ length: PREDETERMINADO_PARRILLA }, pilotoVacio),
  }
}

export function esParrillaVacia(g: DatosParrilla): boolean {
  return g.drivers.every((d) => d.name.trim() === "")
}

export function resumenParrilla(g: DatosParrilla, idioma: "es" | "en" = "es"): string {
  const ninguno = idioma === "en" ? "empty" : "vacío"
  const lista = g.drivers.map((d, i) => `${i + 1}. ${d.name.trim() || ninguno}`).join(", ")
  const cabeza = idioma === "en" ? "Starting grid" : "Parrilla de salida"
  return `${cabeza}${g.title.trim() ? `: ${g.title.trim()}` : ""}. ${lista}.`
}

function cadena(v: unknown, maximo: number): string {
  return typeof v === "string" ? v.trim().slice(0, maximo) : ""
}

function normalizarPiloto(bruto: unknown): PilotoParrilla {
  const p = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>
  const zoom =
    typeof p.zoom === "number" && Number.isFinite(p.zoom) ? limitarNum(p.zoom, 1, MAXIMO_ZOOM) : 1
  const pct = (v: unknown, alternativa: number) =>
    typeof v === "number" && Number.isFinite(v) ? limitarNum(v, 0, 100) : alternativa

  return {
    name: cadena(p.name, 40),
    number: cadena(p.number, 3).replace(/\D/g, "").slice(0, 2),
    team: cadena(p.team, 40),
    color: esColorHex(p.color) ? p.color : COLOR_PREDETERMINADO,
    photo: urlExternoSeguro(p.photo) ?? "",
    time: cadena(p.time, 14),
    ...(zoom > 1.001
      ? { zoom: Math.round(zoom * 100) / 100, fx: pct(p.fx, 50), fy: pct(p.fy, 25) }
      : {}),
  }
}

// Todo lo que viene de fuera (base de datos o borrador guardado) se revisa antes de usarse
export function normalizarParrilla(bruto: unknown): DatosParrilla | null {
  if (typeof bruto !== "object" || bruto === null) return null
  const o = bruto as Record<string, unknown>
  const lista = Array.isArray(o.drivers) ? (o.drivers as unknown[]) : []

  const pilotos = lista.slice(0, MAXIMO_PARRILLA).map(normalizarPiloto)
  while (pilotos.length < MINIMO_PARRILLA) pilotos.push(pilotoVacio())

  return {
    title: cadena(o.title, 60),
    subtitle: cadena(o.subtitle, 80),
    credit: cadena(o.credit, 80),
    format: o.format === "square" ? "square" : "portrait",
    theme: o.theme === "light" ? "light" : "dark",
    drivers: pilotos,
  }
}