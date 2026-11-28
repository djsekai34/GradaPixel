import type { IconType } from "react-icons"
import { LuGlobe } from "react-icons/lu"
import {
  SiDiscord,
  SiFacebook,
  SiInstagram,
  SiReddit,
  SiTelegram,
  SiTiktok,
  SiTwitch,
  SiX,
  SiYoutube,
} from "react-icons/si"

export type PlataformaCredito =
  | "reddit"
  | "x"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "facebook"
  | "twitch"
  | "discord"
  | "telegram"
  | "web"

// Icono propio subido desde el panel: «custom:» + su identificador
export type EleccionIconoPropio = `custom:${string}`

// auto = según el enlace; none = sin icono
export type EleccionPlataformaCredito = PlataformaCredito | "auto" | "none" | EleccionIconoPropio

// Todos los iconos usan el color del texto: blanco con el modo oscuro y negro con el modo claro
const COLOR_ICONO = "text-foreground"

export const informacionPlataforma: Record<PlataformaCredito, { label: string; Icon: IconType; color: string }> = {
  reddit: { label: "Reddit", Icon: SiReddit, color: COLOR_ICONO },
  x: { label: "X (Twitter)", Icon: SiX, color: COLOR_ICONO },
  instagram: { label: "Instagram", Icon: SiInstagram, color: COLOR_ICONO },
  youtube: { label: "YouTube", Icon: SiYoutube, color: COLOR_ICONO },
  tiktok: { label: "TikTok", Icon: SiTiktok, color: COLOR_ICONO },
  facebook: { label: "Facebook", Icon: SiFacebook, color: COLOR_ICONO },
  twitch: { label: "Twitch", Icon: SiTwitch, color: COLOR_ICONO },
  discord: { label: "Discord", Icon: SiDiscord, color: COLOR_ICONO },
  telegram: { label: "Telegram", Icon: SiTelegram, color: COLOR_ICONO },
  web: { label: "Web", Icon: LuGlobe, color: COLOR_ICONO },
}

export const ordenPlataforma = Object.keys(informacionPlataforma) as PlataformaCredito[]

const PROPIO = /^custom:[a-z0-9]+(-[a-z0-9]+)*$/

export function esEleccionPropia(valor: string): valor is EleccionIconoPropio {
  return valor.length <= 47 && PROPIO.test(valor)
}

export function slugPropio(eleccion: string): string | null {
  return esEleccionPropia(eleccion) ? eleccion.slice("custom:".length) : null
}

export function esEleccionPlataforma(valor: unknown): valor is EleccionPlataformaCredito {
  return (
    valor === "auto" ||
    valor === "none" ||
    (typeof valor === "string" && (Object.hasOwn(informacionPlataforma, valor) || esEleccionPropia(valor)))
  )
}

const HOSTS: [PlataformaCredito, string[]][] = [
  ["reddit", ["reddit.com", "redd.it"]],
  ["x", ["x.com", "twitter.com", "t.co"]],
  ["instagram", ["instagram.com"]],
  ["youtube", ["youtube.com", "youtu.be"]],
  ["tiktok", ["tiktok.com"]],
  ["facebook", ["facebook.com", "fb.com", "fb.me"]],
  ["twitch", ["twitch.tv"]],
  ["discord", ["discord.com", "discord.gg"]],
  ["telegram", ["t.me", "telegram.me"]],
]

export function detectarPlataforma(url: string): PlataformaCredito {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "")
    for (const [plataforma, dominios] of HOSTS) {
      if (dominios.some((d) => host === d || host.endsWith(`.${d}`))) return plataforma
    }
  } catch {
    // Enlace no válido: se trata como una web cualquiera
  }
  return "web"
}

// Solo resuelve los iconos incluidos. Los iconos propios («custom:…») se buscan aparte.
export function resolverPlataforma(eleccion: EleccionPlataformaCredito, url: string | null): PlataformaCredito | null {
  if (eleccion === "none") return null
  if (eleccion === "auto") return url ? detectarPlataforma(url) : null
  if (esEleccionPropia(eleccion)) return null
  return eleccion as PlataformaCredito
}