interface Propiedades {
  cabecera: boolean
  filas: string[][]
  pie?: string
}

export default function BloqueTabla({ cabecera, filas, pie }: Propiedades) {
  const filaCabeza = cabecera && filas.length > 0 ? filas[0] : null
  const filasCuerpo = cabecera ? filas.slice(1) : filas

  return (
    // La región se puede recorrer con el teclado si la tabla no cabe en pantalla
    <div
      role="region"
      aria-label={pie || "Tabla"}
      tabIndex={0}
      className="overflow-x-auto border border-border focus-visible:outline-2 focus-visible:outline-azul"
    >
      <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
        {filaCabeza && (
          <thead>
            <tr>
              {filaCabeza.map((celda, c) => (
                <th
                  key={c}
                  scope="col"
                  className="bg-brand px-3 py-2 font-display text-base font-bold italic uppercase tracking-wide text-white"
                >
                  {celda}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {filasCuerpo.map((fila, r) => (
            <tr key={r} className="even:bg-muted/50">
              {fila.map((celda, c) => (
                <td key={c} className="border-t border-border px-3 py-2 align-top wrap-break-word">
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}