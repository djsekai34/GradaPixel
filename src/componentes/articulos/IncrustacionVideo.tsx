import { useState } from "react"
import { Play } from "lucide-react"
import { useConsentimiento } from "@/componentes/consentimiento/contexto-consentimiento"
import { useT } from "@/componentes/idioma/useT"

const ID_YOUTUBE = /^[\w-]{11}$/

export default function IncrustacionVideo({ idYoutube, titulo }: { idYoutube: string; titulo: string }) {
  const t = useT()
  const { consent: consentimiento, setPanel: establecerPanel } = useConsentimiento()
  const [pulsado, establecerPulsado] = useState(false)

  if (!ID_YOUTUBE.test(idYoutube)) return null

  const permitido = consentimiento?.videos === true || pulsado

  if (!permitido) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 border border-border bg-card p-4 text-center text-foreground">
        <p className="font-display text-xl font-bold italic uppercase">{titulo}</p>
        <button
          type="button"
          onClick={() => establecerPulsado(true)}
          className="inline-flex items-center gap-2 bg-brand px-5 py-2 font-display text-lg font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul"
        >
          <Play size={18} aria-hidden="true" />
          {t("video.load")}
        </button>
        <p className="max-w-md text-xs text-muted-foreground">
          {t("video.noticeA")}{" "}
          <button type="button" onClick={() => establecerPanel("settings")} className="underline">
            {t("footer.cookieSettings")}
          </button>
          {t("video.noticeB")}
        </p>
      </div>
    )
  }

  return (
    <div className="aspect-video w-full bg-black">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${idYoutube}${pulsado ? "?autoplay=1" : ""}`}
        title={titulo}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        className="h-full w-full border-0"
      />
    </div>
  )
}