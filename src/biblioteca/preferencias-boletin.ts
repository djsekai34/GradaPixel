const CLAVE = "gp-newsletter"
const RECORDATORIO_TRAS_MS = 30 * 24 * 3600 * 1000 // si lo cierras, vuelve a los 30 días

export function debeMostrarVentanaEmergente(): boolean {
  try {
    const bruto = localStorage.getItem(CLAVE)
    if (!bruto) return true
    const analizado: unknown = JSON.parse(bruto)
    if (typeof analizado !== "object" || analizado === null) return true
    const d = analizado as { state?: unknown; at?: unknown }

    if (d.state === "subscribed") return false
    if (d.state === "dismissed" && typeof d.at === "number" && Date.now() - d.at < RECORDATORIO_TRAS_MS) {
      return false
    }
    return true
  } catch {
    return true
  }
}

export function recordarVentanaEmergente(situacion: "subscribed" | "dismissed"): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ state: situacion, at: Date.now() }))
  } catch {
    // Si el navegador no deja guardar, el aviso solo se muestra una vez por visita
  }
}
