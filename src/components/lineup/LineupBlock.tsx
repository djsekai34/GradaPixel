import { lineupSummary, type LineupData } from "@/lib/lineup"
import { useIsDark } from "@/lib/use-theme"
import ScaledLineup from "./ScaledLineup"

// Ancho máximo de la alineación cuando va sola dentro del artículo
const WIDTH = "max-w-xl"

interface Props {
  lineup: LineupData
  fill?: boolean // ocupa todo el ancho que tenga (para cuando van dos, una al lado de la otra)
  lang?: "es" | "en"
}

export default function LineupBlock({ lineup, fill = false, lang = "es" }: Props) {
  const dark = useIsDark()
  const themed: LineupData = { ...lineup, theme: dark ? "dark" : "light" }

  return (
    // La imagen se describe con texto para los lectores de pantalla
    <div
      role="img"
      aria-label={lineupSummary(lineup, lang)}
      className={`mx-auto w-full ${fill ? "" : WIDTH}`}
    >
      <ScaledLineup lineup={themed} lang={lang} />
    </div>
  )
}