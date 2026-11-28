export const ESCALAS_TEXTO = [100, 112.5, 125, 150] as const

export interface AjustesA11y {
  textScale: number // posición en TEXT_SCALES (0 = normal)
  contrast: "normal" | "high"
  font: "default" | "legible"
  spacing: "normal" | "wide"
  links: "normal" | "underline"
  motion: "normal" | "reduced"
}

export const AJUSTES_PREDETERMINADOS_A11Y: AjustesA11y = {
  textScale: 0,
  contrast: "normal",
  font: "default",
  spacing: "normal",
  links: "normal",
  motion: "normal",
}

const CLAVE = "gp-accessibility"

function elegir<T extends string>(valor: unknown, permitido: readonly T[], alternativa: T): T {
  return typeof valor === "string" && (permitido as readonly string[]).includes(valor)
    ? (valor as T)
    : alternativa
}

export function esA11yPredeterminado(s: AjustesA11y): boolean {
  return (Object.keys(AJUSTES_PREDETERMINADOS_A11Y) as (keyof AjustesA11y)[]).every((k) => s[k] === AJUSTES_PREDETERMINADOS_A11Y[k])
}

// Se revisa todo al leerlo: si el dato guardado no es válido, se usan los valores normales
export function cargarA11y(): AjustesA11y {
  try {
    const bruto = localStorage.getItem(CLAVE)
    if (!bruto) return AJUSTES_PREDETERMINADOS_A11Y

    const analizado: unknown = JSON.parse(bruto)
    if (typeof analizado !== "object" || analizado === null) return AJUSTES_PREDETERMINADOS_A11Y
    const o = analizado as Record<string, unknown>

    const escala =
      typeof o.textScale === "number" &&
      Number.isInteger(o.textScale) &&
      o.textScale >= 0 &&
      o.textScale < ESCALAS_TEXTO.length
        ? o.textScale
        : 0

    return {
      textScale: escala,
      contrast: elegir(o.contrast, ["normal", "high"] as const, "normal"),
      font: elegir(o.font, ["default", "legible"] as const, "default"),
      spacing: elegir(o.spacing, ["normal", "wide"] as const, "normal"),
      links: elegir(o.links, ["normal", "underline"] as const, "normal"),
      motion: elegir(o.motion, ["normal", "reduced"] as const, "normal"),
    }
  } catch {
    return AJUSTES_PREDETERMINADOS_A11Y
  }
}

export function guardarA11y(s: AjustesA11y): void {
  try {
    if (esA11yPredeterminado(s)) localStorage.removeItem(CLAVE)
    else localStorage.setItem(CLAVE, JSON.stringify(s))
  } catch {
    // Sin almacenamiento, los ajustes valen solo durante esta visita
  }
}

function establecerMarca(el: HTMLElement, nombre: string, valor: string | null) {
  if (valor === null) el.removeAttribute(nombre)
  else el.setAttribute(nombre, valor)
}

// Los ajustes se aplican como atributos en <html>; el CSS hace el resto
export function aplicarA11y(s: AjustesA11y): void {
  const el = document.documentElement
  el.style.fontSize = s.textScale > 0 ? `${ESCALAS_TEXTO[s.textScale]}%` : ""
  establecerMarca(el, "data-contrast", s.contrast === "high" ? "high" : null)
  establecerMarca(el, "data-font", s.font === "legible" ? "legible" : null)
  establecerMarca(el, "data-spacing", s.spacing === "wide" ? "wide" : null)
  establecerMarca(el, "data-links", s.links === "underline" ? "underline" : null)
  establecerMarca(el, "data-motion", s.motion === "reduced" ? "reduced" : null)
}