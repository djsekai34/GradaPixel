import { useId } from "react"
import { CELDA_MAXIMO_TABLA, COLUMNAS_MAXIMO_TABLA, FILAS_MAXIMO_TABLA } from "@/biblioteca/tabla"
import { claseBoton, claseEntrada } from "./estilos"

export interface ValorTabla {
  header: boolean
  rows: string[][]
  caption: string
}

interface Propiedades {
  valor: ValorTabla
  alCambiar: (valor: ValorTabla) => void
}

const pequeno =
  "border border-border px-2 py-1 text-xs transition-colors hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"

export default function EditorTabla({ valor, alCambiar }: Propiedades) {
  const uid = useId()
  const { rows: filas, header: cabecera } = valor
  const columnas = filas[0]?.length ?? 1

  function establecerFilas(siguiente: string[][]) {
    alCambiar({ ...valor, rows: siguiente })
  }

  function establecerCelda(r: number, c: number, texto: string) {
    establecerFilas(filas.map((fila, i) => (i === r ? fila.map((celda, j) => (j === c ? texto : celda)) : fila)))
  }
  function agregarFila() {
    if (filas.length >= FILAS_MAXIMO_TABLA) return
    establecerFilas([...filas, Array.from({ length: columnas }, () => "")])
  }
  function agregarColumna() {
    if (columnas >= COLUMNAS_MAXIMO_TABLA) return
    establecerFilas(filas.map((fila) => [...fila, ""]))
  }
  function quitarFila(r: number) {
    if (filas.length <= 1) return
    establecerFilas(filas.filter((_, i) => i !== r))
  }
  function quitarColumna(c: number) {
    if (columnas <= 1) return
    establecerFilas(filas.map((fila) => fila.filter((_, j) => j !== c)))
  }

  // Pegar desde Excel o Google Sheets: las celdas copiadas llenan la tabla desde esta casilla
  function pegar(r: number, c: number, texto: string) {
    const lineas = texto.replace(/\r/g, "").split("\n")
    if (lineas.length > 1 && lineas[lineas.length - 1] === "") lineas.pop()
    const parrilla = lineas.map((l) => l.split("\t"))

    const filasNecesarias = Math.min(FILAS_MAXIMO_TABLA, r + parrilla.length)
    const columnasNecesarias = Math.min(COLUMNAS_MAXIMO_TABLA, c + Math.max(...parrilla.map((g) => g.length)))
    const ancho = Math.max(columnas, columnasNecesarias)

    const base = filas.map((fila) => [...fila])
    while (base.length < filasNecesarias) base.push([])
    for (const fila of base) while (fila.length < ancho) fila.push("")

    parrilla.forEach((celdas, i) =>
      celdas.forEach((celda, j) => {
        const rr = r + i
        const cc = c + j
        if (rr < FILAS_MAXIMO_TABLA && cc < COLUMNAS_MAXIMO_TABLA) {
          base[rr][cc] = celda.trim().slice(0, CELDA_MAXIMO_TABLA)
        }
      })
    )
    establecerFilas(base)
  }

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={cabecera}
          onChange={(e) => alCambiar({ ...valor, header: e.target.checked })}
          className="size-4 accent-azul"
        />
        La primera fila es la cabecera (los títulos de las columnas)
      </label>

      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              {Array.from({ length: columnas }, (_, c) => (
                <th key={c} scope="col" className="min-w-36 text-left font-normal">
                  <button
                    type="button"
                    disabled={columnas <= 1}
                    onClick={() => quitarColumna(c)}
                    aria-label={`Quitar la columna ${c + 1}`}
                    className={`${pequeno} w-full`}
                  >
                    Quitar columna {c + 1}
                  </button>
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, r) => (
              <tr key={r}>
                {fila.map((celda, c) => (
                  <td key={c}>
                    <input
                      value={celda}
                      maxLength={CELDA_MAXIMO_TABLA}
                      aria-label={`Fila ${r + 1}, columna ${c + 1}${cabecera && r === 0 ? " (cabecera)" : ""}`}
                      onChange={(e) => establecerCelda(r, c, e.target.value)}
                      onPaste={(e) => {
                        const texto = e.clipboardData.getData("text")
                        // Una sola celda copiada se pega como siempre
                        if (!/[\t\n]/.test(texto.replace(/\r?\n$/, ""))) return
                        e.preventDefault()
                        pegar(r, c, texto)
                      }}
                      className={`${claseEntrada} ${cabecera && r === 0 ? "font-bold" : ""}`}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    disabled={filas.length <= 1}
                    onClick={() => quitarFila(r)}
                    aria-label={`Quitar la fila ${r + 1}`}
                    className={pequeno}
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
        <button type="button" onClick={agregarFila} disabled={filas.length >= FILAS_MAXIMO_TABLA} className={claseBoton}>
          + Fila
        </button>
        <button type="button" onClick={agregarColumna} disabled={columnas >= COLUMNAS_MAXIMO_TABLA} className={claseBoton}>
          + Columna
        </button>
        <span className="text-xs text-muted-foreground">
          {filas.length}/{FILAS_MAXIMO_TABLA} filas · {columnas}/{COLUMNAS_MAXIMO_TABLA} columnas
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
          value={valor.caption}
          maxLength={300}
          onChange={(e) => alCambiar({ ...valor, caption: e.target.value })}
          className={claseEntrada}
        />
      </div>
    </div>
  )
}