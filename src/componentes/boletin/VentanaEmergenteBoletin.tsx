import { useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { useConsentimiento } from "@/componentes/consentimiento/contexto-consentimiento"
import { useT } from "@/componentes/idioma/useT"
import Logo from "@/componentes/estructura/Logo"
import { recordarVentanaEmergente, debeMostrarVentanaEmergente } from "@/biblioteca/preferencias-boletin"
import { supabase } from "@/biblioteca/supabase"
import FormularioBoletin from "./FormularioBoletin"

const RETRASO_MS = 15_000
const PROPORCION_SCROLL = 0.6

function esPaginaContenido(rutaActual: string): boolean {
  return rutaActual === "/" || rutaActual.startsWith("/articulo/") || rutaActual.startsWith("/categoria/")
}

export default function VentanaEmergenteBoletin() {
  const t = useT()
  const { pathname: rutaActual } = useLocation()
  const { panel } = useConsentimiento()
  const refDialogo = useRef<HTMLDialogElement>(null)
  const refMostrado = useRef(false)
  const [abierto, establecerAbierto] = useState(false)
  const [suscrito, establecerSuscrito] = useState(false)

  // No se muestra si el banner de cookies sigue abierto
  const elegible = supabase !== null && esPaginaContenido(rutaActual) && panel === "closed" && !abierto

  useEffect(() => {
    if (!elegible || refMostrado.current || !debeMostrarVentanaEmergente()) return

    function mostrar() {
      if (refMostrado.current) return
      refMostrado.current = true
      establecerAbierto(true)
    }
    function alScroll() {
      const maximo = document.documentElement.scrollHeight - window.innerHeight
      if (maximo > 0 && window.scrollY / maximo >= PROPORCION_SCROLL) mostrar()
    }

    const temporizador = window.setTimeout(mostrar, RETRASO_MS)
    window.addEventListener("scroll", alScroll, { passive: true })
    return () => {
      window.clearTimeout(temporizador)
      window.removeEventListener("scroll", alScroll)
    }
  }, [elegible])

  useEffect(() => {
    const dialogo = refDialogo.current
    if (abierto && dialogo && !dialogo.open) dialogo.showModal()
  }, [abierto])

  function manejarCierre() {
    recordarVentanaEmergente(suscrito ? "subscribed" : "dismissed")
    establecerAbierto(false)
  }

  if (!abierto) return null

  return (
    <dialog
      ref={refDialogo}
      onClose={manejarCierre}
      onClick={(e) => {
        // Pulsar en el fondo oscuro cierra el aviso
        if (e.target === e.currentTarget) refDialogo.current?.close()
      }}
      aria-labelledby="newsletter-title"
      className="m-auto max-h-[90vh] w-[min(92vw,28rem)] overflow-y-auto border-t-4 border-brand bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/60"
    >
      <div className="p-6">
        <div className="flex justify-center">
          <Logo className="h-16 w-auto" />
        </div>
        <h2
          id="newsletter-title"
          className="mt-4 text-center font-display text-3xl font-bold italic uppercase leading-none"
        >
          {t("footer.newsletterA")} <span className="text-azul">{t("footer.newsletterB")}</span>
        </h2>
        <p className="mt-3 text-center text-sm text-muted-foreground">{t("footer.newsletterText")}</p>

        <div className="mt-5">
          <FormularioBoletin
            alSuscribirse={() => {
              establecerSuscrito(true)
              recordarVentanaEmergente("subscribed")
            }}
            alNavegar={() => refDialogo.current?.close()}
          />
        </div>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => refDialogo.current?.close()}
            className="text-sm text-muted-foreground underline hover:text-foreground"
          >
            {suscrito ? t("newsletter.close") : t("newsletter.noThanks")}
          </button>
        </div>
      </div>
    </dialog>
  )
}