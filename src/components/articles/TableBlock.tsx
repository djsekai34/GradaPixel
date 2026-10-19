interface Props {
  header: boolean
  rows: string[][]
  caption?: string
}

export default function TableBlock({ header, rows, caption }: Props) {
  const headRow = header && rows.length > 0 ? rows[0] : null
  const bodyRows = header ? rows.slice(1) : rows

  return (
    // La región se puede recorrer con el teclado si la tabla no cabe en pantalla
    <div
      role="region"
      aria-label={caption || "Tabla"}
      tabIndex={0}
      className="overflow-x-auto border border-border focus-visible:outline-2 focus-visible:outline-azul"
    >
      <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
        {headRow && (
          <thead>
            <tr>
              {headRow.map((cell, c) => (
                <th
                  key={c}
                  scope="col"
                  className="bg-brand px-3 py-2 font-display text-base font-bold italic uppercase tracking-wide text-white"
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {bodyRows.map((row, r) => (
            <tr key={r} className="even:bg-muted/50">
              {row.map((cell, c) => (
                <td key={c} className="border-t border-border px-3 py-2 align-top wrap-break-word">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}