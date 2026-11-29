import { useState, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { motion, useReducedMotion } from "motion/react"
import { Check, Send } from "lucide-react"
import { useT } from "@/componentes/idioma/useT"
import {
  ErrorEnvioContacto,
  clavesMotivoContacto,
  motivosContacto,
  esquemaContacto,
  enviarMensajeContacto,
  type ValoresContacto,
} from "@/biblioteca/contacto"
import { esClave, type Clave } from "@/biblioteca/diccionario"
import { sitio } from "@/biblioteca/sitio"
import { claseCampo, claseCampoInvalido } from "@/biblioteca/estilos-formulario"

const MAXIMO_MENSAJE = 2000
const ENFRIAMIENTO_MS = 30_000

const claseEntrada = (invalido: boolean) => (invalido ? claseCampoInvalido : claseCampo)

function Campo({
  id,
  etiqueta,
  error,
  children,
}: {
  id: string
  etiqueta: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block font-display text-base font-bold uppercase italic tracking-wide"
      >
        {etiqueta}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export default function FormularioContacto() {
  const t = useT()
  const reducirMovimiento = useReducedMotion()
  const [enviado, establecerEnviado] = useState(false)
  // Se guarda la clave del mensaje, no el texto: si cambias de idioma, se traduce solo
  const [errorEnvio, establecerErrorEnvio] = useState<Clave | null>(null)
  const [enfriamientoHasta, establecerEnfriamientoHasta] = useState(0)

  const {
    register: registrar,
    handleSubmit: manejarEnvio,
    control,
    reset: restablecer,
    formState: { errors: errores, isSubmitting: estaEnviando },
  } = useForm<ValoresContacto>({
    resolver: zodResolver(esquemaContacto),
    defaultValues: { name: "", email: "", reason: "", message: "", consent: false, website: "" },
    mode: "onTouched",
  })

  const mensaje = useWatch({ control, name: "message" })

  // Los avisos de validación llegan como claves del diccionario
  const traducirError = (texto?: string) => (texto === undefined ? undefined : esClave(texto) ? t(texto) : texto)

  async function alEnviar(valores: ValoresContacto) {
    establecerErrorEnvio(null)

    // Los robots rellenan el campo trampa: se les responde «ok» sin enviar nada
    if (valores.website) {
      establecerEnviado(true)
      return
    }
    if (Date.now() < enfriamientoHasta) {
      establecerErrorEnvio("contact.cooldown")
      return
    }

    try {
      await enviarMensajeContacto(valores)
      establecerEnfriamientoHasta(Date.now() + ENFRIAMIENTO_MS)
      restablecer()
      establecerEnviado(true)
    } catch (e) {
      establecerErrorEnvio(e instanceof ErrorEnvioContacto ? e.key : "contact.sendFailed")
    }
  }

  if (enviado) {
    return (
      <motion.div
        role="status"
        initial={reducirMovimiento ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="border border-azul bg-azul/10 p-6"
      >
        <div className="flex size-10 items-center justify-center bg-brand text-white">
          <Check size={22} aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-display text-3xl font-bold italic uppercase leading-none">
          {t("contact.sentA")} <span className="text-azul">{t("contact.sentB")}</span>
          {t("contact.sentC")}
        </h2>
        <p className="mt-2 font-serif">{t("contact.sentText")}</p>
        <button
          type="button"
          onClick={() => establecerEnviado(false)}
          className="mt-5 border border-foreground px-5 py-2 font-display text-base font-bold uppercase italic tracking-wide transition-colors hover:bg-foreground hover:text-background"
        >
          {t("contact.sendAnother")}
        </button>
      </motion.div>
    )
  }

  return (
    <form onSubmit={manejarEnvio(alEnviar)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id="contact-name" etiqueta={t("contact.name")} error={traducirError(errores.name?.message)}>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            aria-invalid={Boolean(errores.name)}
            aria-describedby={errores.name ? "contact-name-error" : undefined}
            className={claseEntrada(Boolean(errores.name))}
            {...registrar("name")}
          />
        </Campo>

        <Campo id="contact-email" etiqueta={t("contact.email")} error={traducirError(errores.email?.message)}>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errores.email)}
            aria-describedby={errores.email ? "contact-email-error" : undefined}
            className={claseEntrada(Boolean(errores.email))}
            {...registrar("email")}
          />
        </Campo>
      </div>

      <Campo id="contact-reason" etiqueta={t("contact.reason")} error={traducirError(errores.reason?.message)}>
        <select
          id="contact-reason"
          aria-invalid={Boolean(errores.reason)}
          aria-describedby={errores.reason ? "contact-reason-error" : undefined}
          className={claseEntrada(Boolean(errores.reason))}
          {...registrar("reason")}
        >
          <option value="">{t("contact.reasonPlaceholder")}</option>
          {motivosContacto.map((r) => (
            // El valor que se envía sigue siendo el de siempre; lo que cambia es el texto que se ve
            <option key={r} value={r}>
              {t(clavesMotivoContacto[r], { name: sitio.name })}
            </option>
          ))}
        </select>
      </Campo>

      <Campo id="contact-message" etiqueta={t("contact.message")} error={traducirError(errores.message?.message)}>
        <textarea
          id="contact-message"
          rows={7}
          maxLength={MAXIMO_MENSAJE}
          aria-invalid={Boolean(errores.message)}
          aria-describedby={errores.message ? "contact-message-error" : undefined}
          className={claseEntrada(Boolean(errores.message))}
          {...registrar("message")}
        />
        <p className="mt-1 text-right text-xs text-muted-foreground">
          {mensaje?.length ?? 0}/{MAXIMO_MENSAJE}
        </p>
      </Campo>

      {/* Campo trampa: oculto para las personas */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>
          {t("contact.honeypot")}
          <input tabIndex={-1} autoComplete="off" {...registrar("website")} />
        </label>
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            aria-invalid={Boolean(errores.consent)}
            aria-describedby={errores.consent ? "contact-consent-error" : undefined}
            className="mt-0.5 size-4 shrink-0 accent-azul"
            {...registrar("consent")}
          />
          <span>
            {t("contact.consentA")}{" "}
            <Link to="/privacidad" className="text-azul underline">
              {t("contact.consentLink")}
            </Link>{" "}
            {t("contact.consentB", { name: sitio.name })}
          </span>
        </label>
        {errores.consent && (
          <p id="contact-consent-error" role="alert" className="mt-1 text-sm text-destructive">
            {traducirError(errores.consent.message)}
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          <strong>{t("contact.legalControllerLabel")}</strong> {sitio.owner}.{" "}
          <strong>{t("contact.legalPurposeLabel")}</strong> {t("contact.legalPurpose")}{" "}
          <strong>{t("contact.legalBasisLabel")}</strong> {t("contact.legalBasis")}{" "}
          <strong>{t("contact.legalRecipientsLabel")}</strong> {t("contact.legalRecipients")}{" "}
          <strong>{t("contact.legalRightsLabel")}</strong> {t("contact.legalRights")}
        </p>
      </div>

      {errorEnvio && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorEnvio)}{" "}
          <a href={`mailto:${sitio.email}`} className="underline">
            {sitio.email}
          </a>
        </p>
      )}

      <button
        type="submit"
        disabled={estaEnviando}
        className="inline-flex items-center gap-2 bg-brand px-6 py-2.5 font-display text-lg font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send size={18} aria-hidden="true" />
        {estaEnviando ? t("contact.sending") : t("contact.send")}
      </button>
    </form>
  )
}