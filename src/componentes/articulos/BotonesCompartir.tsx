import { useState } from "react"
import { Check, Link2 } from "lucide-react"
import { useT } from "@/componentes/idioma/useT"

export default function BotonesCompartir({ titulo, url: urlParaCompartir }: { titulo: string; url?: string }) {
  const t = useT()
  const [copiado, establecerCopiado] = useState(false)

  const url = urlParaCompartir ?? window.location.href
  const texto = encodeURIComponent(titulo)
  const enlace = encodeURIComponent(url)

  const redes = [
    { name: "X", href: `https://twitter.com/intent/tweet?text=${texto}&url=${enlace}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${texto}%20${enlace}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enlace}` },
  ]

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(url)
      establecerCopiado(true)
      setTimeout(() => establecerCopiado(false), 2000)
    } catch {
      // Si el navegador no permite copiar, no hacemos nada
    }
  }

  const claseBoton =
    "border border-border px-3 py-1.5 font-display text-base font-bold uppercase italic tracking-wide transition-colors hover:border-azul hover:text-azul"

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 font-display text-base font-bold uppercase italic text-muted-foreground">
        {t("share.label")}
      </span>
      {redes.map((n) => (
        <a
          key={n.name}
          href={n.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("share.on", { network: n.name })}
          className={claseBoton}
        >
          {n.name}
        </a>
      ))}
      <button type="button" onClick={copiarEnlace} className={`${claseBoton} inline-flex items-center gap-1.5`}>
        {copiado ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
        {copiado ? t("share.copied") : t("share.copy")}
      </button>
      {/* Avisa a los lectores de pantalla cuando se ha copiado el enlace */}
      <span role="status" className="sr-only">
        {copiado ? t("share.copiedStatus") : ""}
      </span>
    </div>
  )
}