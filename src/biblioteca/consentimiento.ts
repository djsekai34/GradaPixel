export interface Consentimiento {
  version: number
  videos: boolean
  savedAt: number
}

export const CLAVE_CONSENTIMIENTO = "gp-cookie-consent"
// Súbela cuando añadas una categoría nueva: se volverá a preguntar a todos
export const VERSION_CONSENTIMIENTO = 2
const EDAD_MAXIMA_MS = 1000 * 60 * 60 * 24 * 730 // unos 24 meses

export function leerConsentimiento(): Consentimiento | null {
  try {
    const bruto = localStorage.getItem(CLAVE_CONSENTIMIENTO)
    if (!bruto) return null

    const datos: unknown = JSON.parse(bruto)
    if (typeof datos !== "object" || datos === null) return null

    const c = datos as Partial<Consentimiento>
    if (c.version !== VERSION_CONSENTIMIENTO) return null
    if (typeof c.videos !== "boolean" || typeof c.savedAt !== "number") return null
    if (Date.now() - c.savedAt > EDAD_MAXIMA_MS) return null

    return { version: c.version, videos: c.videos, savedAt: c.savedAt }
  } catch {
    return null
  }
}

export function escribirConsentimiento(videos: boolean): Consentimiento {
  const consentimiento: Consentimiento = { version: VERSION_CONSENTIMIENTO, videos, savedAt: Date.now() }
  try {
    localStorage.setItem(CLAVE_CONSENTIMIENTO, JSON.stringify(consentimiento))
  } catch {
    // Si el navegador no deja guardar, la elección vale solo durante esta visita
  }
  return consentimiento
}