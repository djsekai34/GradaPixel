import { useId } from "react"
import { TABLE_MAX_CELL, TABLE_MAX_COLS, TABLE_MAX_ROWS } from "@/lib/table"
import { buttonClass, inputClass } from "./ui"

export interface TableValue {
  header: boolean
  rows: string[][]
  caption: string
}

interface Props {
  value: TableValue
  onChange: (value: TableValue) => void
}

const small =
  "border border-border px-2 py-1 text-xs transition-colors hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"

export default function TableEditor({ value, onChange }: Props) {
  const uid = useId()
  const { rows, header } = value
  const cols = rows[0]?.length ?? 1

  function setRows(next: string[][]) {
    onChange({ ...value, rows: next })
  }

  function setCell(r: number, c: number, text: string) {
    setRows(rows.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? text : cell)) : row)))
  }
  function addRow() {
    if (rows.length >= TABLE_MAX_ROWS) return
    setRows([...rows, Array.from({ length: cols }, () => "")])
  }
  function addCol() {
    if (cols >= TABLE_MAX_COLS) return
    setRows(rows.map((row) => [...row, ""]))
  }
  function removeRow(r: number) {
    if (rows.length <= 1) return
    setRows(rows.filter((_, i) => i !== r))
  }
  function removeCol(c: number) {
    if (cols <= 1) return
    setRows(rows.map((row) => row.filter((_, j) => j !== c)))
  }

  // Pegar desde Excel o Google Sheets: las celdas copiadas llenan la tabla desde esta casilla
  function paste(r: number, c: number, text: string) {
    const lines = text.replace(/\r/g, "").split("\n")
    if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop()
    const grid = lines.map((l) => l.split("\t"))

    const needRows = Math.min(TABLE_MAX_ROWS, r + grid.length)
    const needCols = Math.min(TABLE_MAX_COLS, c + Math.max(...grid.map((g) => g.length)))
    const width = Math.max(cols, needCols)

    const base = rows.map((row) => [...row])
    while (base.length < needRows) base.push([])
    for (const row of base) while (row.length < width) row.push("")

    grid.forEach((cells, i) =>
      cells.forEach((cell, j) => {
        const rr = r + i
        const cc = c + j
        if (rr < TABLE_MAX_ROWS && cc < TABLE_MAX_COLS) {
          base[rr][cc] = cell.trim().slice(0, TABLE_MAX_CELL)
        }
      })
    )
    setRows(base)
  }

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={header}
          onChange={(e) => onChange({ ...value, header: e.target.checked })}
          className="size-4 accent-azul"
        />
        La primera fila es la cabecera (los títulos de las columnas)
      </label>

      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              {Array.from({ length: cols }, (_, c) => (
                <th key={c} scope="col" className="min-w-36 text-left font-normal">
                  <button
                    type="button"
                    disabled={cols <= 1}
                    onClick={() => removeCol(c)}
                    aria-label={`Quitar la columna ${c + 1}`}
                    className={`${small} w-full`}
                  >
                    Quitar columna {c + 1}
                  </button>
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c}>
                    <input
                      value={cell}
                      maxLength={TABLE_MAX_CELL}
                      aria-label={`Fila ${r + 1}, columna ${c + 1}${header && r === 0 ? " (cabecera)" : ""}`}
                      onChange={(e) => setCell(r, c, e.target.value)}
                      onPaste={(e) => {
                        const text = e.clipboardData.getData("text")
                        // Una sola celda copiada se pega como siempre
                        if (!/[\t\n]/.test(text.replace(/\r?\n$/, ""))) return
                        e.preventDefault()
                        paste(r, c, text)
                      }}
                      className={`${inputClass} ${header && r === 0 ? "font-bold" : ""}`}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    disabled={rows.length <= 1}
                    onClick={() => removeRow(r)}
                    aria-label={`Quitar la fila ${r + 1}`}
                    className={small}
                  >
                    Quitar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={addRow} disabled={rows.length >= TABLE_MAX_ROWS} className={buttonClass}>
          + Fila
        </button>
        <button type="button" onClick={addCol} disabled={cols >= TABLE_MAX_COLS} className={buttonClass}>
          + Columna
        </button>
        <span className="text-xs text-muted-foreground">
          {rows.length}/{TABLE_MAX_ROWS} filas · {cols}/{TABLE_MAX_COLS} columnas
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Consejo: copia una tabla de Excel o Google Sheets y pégala en una casilla: se rellena entera.
      </p>

      <div>
        <label htmlFor={`${uid}-caption`} className="mb-1 block text-sm font-bold">
          Título o pie de la tabla (opcional)
        </label>
        <input
          id={`${uid}-caption`}
          value={value.caption}
          maxLength={300}
          onChange={(e) => onChange({ ...value, caption: e.target.value })}
          className={inputClass}
        />
      </div>
    </div>
  )
}