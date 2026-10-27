import { useState } from "react"
import { Check, Link2 } from "lucide-react"
import { useT } from "@/components/language/useT"

export default function ShareButtons({ title, url: shareUrl }: { title: string; url?: string }) {
  const t = useT()
  const [copied, setCopied] = useState(false)

  const url = shareUrl ?? window.location.href
  const text = encodeURIComponent(title)
  const link = encodeURIComponent(url)

  const networks = [
    { name: "X", href: `https://twitter.com/intent/tweet?text=${text}&url=${link}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${text}%20${link}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${link}` },
  ]

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Si el navegador no permite copiar, no hacemos nada
    }
  }

  const buttonClass =
    "border border-border px-3 py-1.5 font-display text-base font-bold uppercase italic tracking-wide transition-colors hover:border-azul hover:text-azul"

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 font-display text-base font-bold uppercase italic text-muted-foreground">
        {t("share.label")}
      </span>
      {networks.map((n) => (
        <a
          key={n.name}
          href={n.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("share.on", { network: n.name })}
          className={buttonClass}
        >
          {n.name}
        </a>
      ))}
      <button type="button" onClick={copyLink} className={`${buttonClass} inline-flex items-center gap-1.5`}>
        {copied ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
        {copied ? t("share.copied") : t("share.copy")}
      </button>
      {/* Avisa a los lectores de pantalla cuando se ha copiado el enlace */}
      <span role="status" className="sr-only">
        {copied ? t("share.copiedStatus") : ""}
      </span>
    </div>
  )
}