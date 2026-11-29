import { useMemo } from "react"
import { claseTextoEnriquecido, sanearEnriquecido } from "@/biblioteca/texto-enriquecido"

// El HTML se vuelve a limpiar aquí aunque ya viniera limpio: nunca se muestra nada sin pasar por el filtro
export default function TextoEnriquecido({ html }: { html: string }) {
  const seguro = useMemo(() => sanearEnriquecido(html), [html])
  if (!seguro) return null
  return <div className={claseTextoEnriquecido} dangerouslySetInnerHTML={{ __html: seguro }} />
}
