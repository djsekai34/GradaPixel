export const TABLE_MAX_ROWS = 30
export const TABLE_MAX_COLS = 8
export const TABLE_MAX_CELL = 300

export function isTableEmpty(rows: string[][]): boolean {
  return rows.every((r) => r.every((c) => c.trim() === ""))
}

// Deja la tabla rectangular, con los límites y sin textos de más
export function normalizeRows(rows: string[][]): string[][] {
  const limited = rows
    .slice(0, TABLE_MAX_ROWS)
    .map((r) => r.slice(0, TABLE_MAX_COLS).map((c) => c.trim().slice(0, TABLE_MAX_CELL)))
  const cols = Math.max(1, ...limited.map((r) => r.length))
  return limited.map((r) => [...r, ...Array.from({ length: cols - r.length }, () => "")])
}

// Quita las filas vacías del final (se quedan cuando se añaden filas de más)
export function trimTrailingEmptyRows(rows: string[][]): string[][] {
  let end = rows.length
  while (end > 1 && rows[end - 1].every((c) => c === "")) end--
  return rows.slice(0, end)
}