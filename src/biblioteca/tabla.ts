export const FILAS_MAXIMO_TABLA = 30
export const COLUMNAS_MAXIMO_TABLA = 8
export const CELDA_MAXIMO_TABLA = 300

export function esTablaVacia(filas: string[][]): boolean {
  return filas.every((r) => r.every((c) => c.trim() === ""))
}

// Deja la tabla rectangular, con los límites y sin textos de más
export function normalizarFilas(filas: string[][]): string[][] {
  const limitado = filas
    .slice(0, FILAS_MAXIMO_TABLA)
    .map((r) => r.slice(0, COLUMNAS_MAXIMO_TABLA).map((c) => c.trim().slice(0, CELDA_MAXIMO_TABLA)))
  const columnas = Math.max(1, ...limitado.map((r) => r.length))
  return limitado.map((r) => [...r, ...Array.from({ length: columnas - r.length }, () => "")])
}

// Quita las filas vacías del final (se quedan cuando se añaden filas de más)
export function recortarFilasVaciasFinales(filas: string[][]): string[][] {
  let fin = filas.length
  while (fin > 1 && filas[fin - 1].every((c) => c === "")) fin--
  return filas.slice(0, fin)
}