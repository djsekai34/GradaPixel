import { useId, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { useT } from "@/componentes/idioma/useT"
import { claseCampo } from "@/biblioteca/estilos-formulario"
import { suscribir } from "@/biblioteca/boletin"
import { sitio } from "@/biblioteca/sitio"
import { textoError } from "./texto-error"

interface Propiedades {
  alSuscribirse?: () => void
  alNavegar?: () => void // para cerrar el pop-up si pulsan el enlace de privacidad
}

export default function FormularioBoletin({ alSuscribirse, alNavegar }: Propiedades) {
  const t = useT()
  const uid = useId()
  const [correo, establecerCorreo] = useState("")
  const [consentimiento, establecerConsentimiento] = useState(false)
  const [sitioWeb, establecerSitioWeb] = useState("") // campo trampa para robots

  const mutacion = useMutation({
    mutationFn: () => suscribir(correo.trim(), consentimiento, sitioWeb),
    onSuccess: () => alSuscribirse?.(),
  })

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (consentimiento && correo.trim()) mutacion.mutate()
  }

  if (mutacion.isSuccess) {
    return (
      <div role="status" className="border border-azul bg-azul/10 p-4 text-sm">
        <p className="font-bold">{t("newsletter.almostReady")}</p>
        <p className="mt-1">
          {t("newsletter.checkEmailA")} <strong>{correo.trim()}</strong> {t("newsletter.checkEmailB")}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={alEnviar} className="space-y-3">
      <div>
        <label htmlFor={`${uid}-email`} className="mb-1 block text-sm font-bold">
          {t("newsletter.yourEmail")}
        </label>
        <input
          id={`${uid}-email`}
          type="email"
          required
          autoComplete="email"
          value={correo}
          onChange={(e) => establecerCorreo(e.target.value)}
          className={claseCampo}
        />
      </div>

      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>
          {t("newsletter.honeypot")}
          <input
            tabIndex={-1}
            autoComplete="off"
            value={sitioWeb}
            onChange={(e) => establecerSitioWeb(e.target.value)}
          />
        </label>
      </div>

      <label className="flex items-start gap-3 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={consentimiento}
          onChange={(e) => establecerConsentimiento(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-azul"
        />
        <span>
          {t("newsletter.consent")} <strong>{t("newsletter.controllerLabel")}</strong> {sitio.owner}.{" "}
          <strong>{t("newsletter.purposeLabel")}</strong> {t("newsletter.purpose")}{" "}
          <strong>{t("newsletter.basisLabel")}</strong> {t("newsletter.basis")}{" "}
          {t("newsletter.moreInfo")}{" "}
          <Link to="/privacidad" onClick={alNavegar} className="text-azul underline">
            {t("newsletter.privacyLink")}
          </Link>
          .
        </span>
      </label>

      {mutacion.isError && (
        <p role="alert" className="text-sm text-destructive">
          {textoError(mutacion.error, t, "newsletter.err.subscribe")}
        </p>
      )}

      <button
        type="submit"
        disabled={!consentimiento || correo.trim() === "" || mutacion.isPending}
        className="bg-brand px-5 py-2 font-display text-base font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul disabled:cursor-not-allowed disabled:opacity-50"
      >
        {mutacion.isPending ? t("newsletter.sending") : t("newsletter.subscribe")}
      </button>
    </form>
  )
}