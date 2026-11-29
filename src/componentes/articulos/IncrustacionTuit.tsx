import { useEffect, useRef, useState } from "react"
import { ExternalLink } from "lucide-react"
import { SiX } from "react-icons/si"
import { useConsentimiento } from "@/componentes/consentimiento/contexto-consentimiento"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { useT } from "@/componentes/idioma/useT"
import { analizarUrlTuit } from "@/biblioteca/tuit"

interface ApiTwitter {
  ready?: (retorno: (twttr: ApiTwitter) => void) => void
  widgets?: {
    createTweet: (
      id: string,
      objetivo: HTMLElement,
      opciones?: Record<string, unknown>
    ) => Promise<HTMLElement | undefined>
  }
}

declare global {
  interface Window {
    twttr?: ApiTwitter
  }
}

const URL_SCRIPT = "https://platform.twitter.com/widgets.js"
let cargador: Promise<ApiTwitter> | null = null

// El script de X se descarga una sola vez, y solo cuando alguien quiere ver un tuit
function cargarWidgets(): Promise<ApiTwitter> {
  if (cargador) return cargador

  cargador = new Promise<ApiTwitter>((resolver, rechazar) => {
    if (window.twttr?.widgets) {
      resolver(window.twttr)
      return
    }

    function alCargar() {
      const api = window.twttr
      if (api?.ready) api.ready((tw) => resolver(tw))
      else if (api?.widgets) resolver(api)
      else {
        cargador = null
        rechazar(new Error("widgets"))
      }
    }

    const script = document.createElement("script")
    script.src = URL_SCRIPT
    script.async = true
    script.onload = alCargar
    script.onerror = () => {
      cargador = null
      script.remove()
      rechazar(new Error("No se ha podido cargar X"))
    }
    document.head.appendChild(script)
  })

  return cargador
}

export default function IncrustacionTuit({ url }: { url: string }) {
  const t = useT()
  const { lang: idioma } = useIdioma()
  const tuit = analizarUrlTuit(url)
  const { consent: consentimiento, setPanel: establecerPanel } = useConsentimiento()
  const [pulsado, establecerPulsado] = useState(false)
  const [estado, establecerEstado] = useState<"loading" | "done" | "error">("loading")
  const refObjetivo = useRef<HTMLDivElement>(null)

  const permitido = tuit !== null && (consentimiento?.videos === true || pulsado)
  const idTuit = tuit?.id

  useEffect(() => {
    const objetivo = refObjetivo.current
    if (!permitido || !idTuit || !objetivo) return

    let cancelado = false
    cargarWidgets()
      .then((api) => {
        if (!api.widgets) throw new Error("widgets")
        return api.widgets.createTweet(idTuit, objetivo, {
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
          dnt: true, // X no usa este tuit para anuncios ni sugerencias personalizadas
          conversation: "none", // sin el hilo de respuestas
          align: "center",
          lang: idioma, // el tuit se ve en el idioma que ha elegido el visitante
        })
      })
      .then((el) => {
        if (cancelado) {
          el?.remove()
          return
        }
        establecerEstado(el ? "done" : "error")
      })
      .catch(() => {
        if (!cancelado) establecerEstado("error")
      })

    return () => {
      cancelado = true
      objetivo.replaceChildren()
    }
  }, [permitido, idTuit, idioma])

  if (!tuit) return null

  const enlace = (
    <a
      href={tuit.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm text-azul underline underline-offset-2"
    >
      <ExternalLink size={14} aria-hidden="true" />
      {t("tweet.view")}
      <span className="sr-only"> {t("tweet.newTab")}</span>
    </a>
  )

  if (!permitido) {
    return (
      <div className="flex flex-col items-center gap-3 border border-border bg-card p-5 text-center">
        <SiX className="size-6" aria-hidden="true" />
        <p className="font-display text-xl font-bold italic uppercase">
          {t("tweet.by", { user: tuit.user })}
        </p>
        <button
          type="button"
          onClick={() => establecerPulsado(true)}
          className="bg-brand px-5 py-2 font-display text-lg font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul"
        >
          {t("tweet.load")}
        </button>
        <p className="max-w-md text-xs text-muted-foreground">
          {t("tweet.noticeA")}{" "}
          <button type="button" onClick={() => establecerPanel("settings")} className="underline">
            {t("footer.cookieSettings")}
          </button>
          {t("tweet.noticeB")}
        </p>
        {enlace}
      </div>
    )
  }

  return (
    <div>
      <div ref={refObjetivo} className="flex justify-center" />
      {estado === "loading" && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {t("tweet.loading")}
        </p>
      )}
      {estado === "error" && (
        <p className="text-center text-sm text-muted-foreground">
          {t("tweet.error")} {enlace}
        </p>
      )}
    </div>
  )
}