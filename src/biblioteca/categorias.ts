export type ColorCategoria =
  | "rojo"
  | "verde"
  | "naranja"
  | "amarillo"
  | "morado"
  | "azul"
  | "marino"

// Clases completas y escritas tal cual, para que Tailwind las detecte
export const coloresCategoria: Record<ColorCategoria, string> = {
  rojo: "bg-cat-lucha text-white",
  verde: "bg-cat-futbol text-white",
  naranja: "bg-cat-baloncesto text-white",
  amarillo: "bg-cat-motor text-white",
  morado: "bg-cat-videojuegos text-white",
  azul: "bg-azul text-white",
  marino: "bg-brand text-white",
}

export const opcionesColor = Object.keys(coloresCategoria) as ColorCategoria[]

export interface Categoria {
  slug: string
  name: string
  color: ColorCategoria
  sortOrder: number
    nameEn: string | null
}

export function esColorCategoria(valor: unknown): valor is ColorCategoria {
  return typeof valor === "string" && Object.hasOwn(coloresCategoria, valor)
}