import { useEffect, useRef, useState } from "react"
import { ExternalLink } from "lucide-react"
import { SiX } from "react-icons/si"
import { useConsent } from "@/components/consents/consent-context"
import { parseTweetUrl } from "@/lib/tweet"

interface TwitterApi {
  ready?: (callback: (twttr: TwitterApi) => void) => void
  widgets?: {
    createTweet: (
      id: string,
      target: HTMLElement,
      options?: Record<string, unknown>
    ) => Promise<HTMLElement | undefined>
  }
}

declare global {
  interface Window {
    twttr?: TwitterApi
  }
}

const SCRIPT_URL = "https://platform.x.com/widgets.js"
let loader: Promise<TwitterApi> | null = null

// El script de X se descarga una sola vez, y solo cuando alguien quiere ver un tuit
function loadWidgets(): Promise<TwitterApi> {
  if (loader) return loader

  loader = new Promise<TwitterApi>((resolve, reject) => {
    if (window.twttr?.widgets) {
      resolve(window.twttr)
      return
    }

    function whenLoaded() {
      const api = window.twttr
      if (api?.ready) api.ready((t) => resolve(t))
      else if (api?.widgets) resolve(api)
      else {
        loader = null
        reject(new Error("widgets"))
      }
    }

    const script = document.createElement("script")
    script.src = SCRIPT_URL
    script.async = true
    script.onload = whenLoaded
    script.onerror = () => {
      loader = null
      script.remove()
      reject(new Error("No se ha podido cargar X"))
    }
    document.head.appendChild(script)
  })

  return loader
}

export default function TweetEmbed({ url }: { url: string }) {
  const tweet = parseTweetUrl(url)
  const { consent, setPanel } = useConsent()
  const [clicked, setClicked] = useState(false)
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading")
  const targetRef = useRef<HTMLDivElement>(null)

  const allowed = tweet !== null && (consent?.videos === true || clicked)
  const tweetId = tweet?.id

  useEffect(() => {
    const target = targetRef.current
    if (!allowed || !tweetId || !target) return

    let cancelled = false
    loadWidgets()
      .then((api) => {
        if (!api.widgets) throw new Error("widgets")
        return api.widgets.createTweet(tweetId, target, {
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
          dnt: true, // X no usa este tuit para anuncios ni sugerencias personalizadas
          conversation: "none", // sin el hilo de respuestas
          align: "center",
          lang: "es",
        })
      })
      .then((el) => {
        if (cancelled) {
          el?.remove()
          return
        }
        setStatus(el ? "done" : "error")
      })
      .catch(() => {
        if (!cancelled) setStatus("error")
      })

    return () => {
      cancelled = true
      target.replaceChildren()
    }
  }, [allowed, tweetId])

  if (!tweet) return null

  const link = (
    <a
      href={tweet.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm text-azul underline underline-offset-2"
    >
      <ExternalLink size={14} aria-hidden="true" />
      Ver el tuit en X
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  )

  if (!allowed) {
    return (
      <div className="flex flex-col items-center gap-3 border border-border bg-card p-5 text-center">
        <SiX className="size-6" aria-hidden="true" />
        <p className="font-display text-xl font-bold italic uppercase">Tuit de @{tweet.user}</p>
        <button
          type="button"
          onClick={() => setClicked(true)}
          className="bg-brand px-5 py-2 font-display text-lg font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul"
        >
          Cargar el tuit aquí
        </button>
        <p className="max-w-md text-xs text-muted-foreground">
          Este contenido es de X. Al pulsar «Cargar el tuit aquí» aceptas que X pueda guardar cookies
          en tu dispositivo, solo para este tuit. Para decidirlo de forma general, usa{" "}
          <button type="button" onClick={() => setPanel("settings")} className="underline">
            Configurar cookies
          </button>
          .
        </p>
        {link}
      </div>
    )
  }

  return (
    <div>
      <div ref={targetRef} className="flex justify-center" />
      {status === "loading" && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Cargando el tuit…
        </p>
      )}
      {status === "error" && (
        <p className="text-center text-sm text-muted-foreground">
          No se ha podido cargar el tuit (puede que ya no exista). {link}
        </p>
      )}
    </div>
  )
}