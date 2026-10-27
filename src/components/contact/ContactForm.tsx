import { useState, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { motion, useReducedMotion } from "motion/react"
import { Check, Send } from "lucide-react"
import { useT } from "@/components/language/useT"
import {
  ContactSendError,
  contactReasonKeys,
  contactReasons,
  contactSchema,
  sendContactMessage,
  type ContactValues,
} from "@/lib/contact"
import { isKey, type Key } from "@/lib/i18n"
import { site } from "@/lib/site"
import { fieldClass, fieldInvalidClass } from "@/lib/form-styles"

const MESSAGE_MAX = 2000
const COOLDOWN_MS = 30_000

const inputClass = (invalid: boolean) => (invalid ? fieldInvalidClass : fieldClass)

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block font-display text-base font-bold uppercase italic tracking-wide"
      >
        {label}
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

export default function ContactForm() {
  const t = useT()
  const reduceMotion = useReducedMotion()
  const [sent, setSent] = useState(false)
  // Se guarda la clave del mensaje, no el texto: si cambias de idioma, se traduce solo
  const [sendError, setSendError] = useState<Key | null>(null)
  const [cooldownUntil, setCooldownUntil] = useState(0)

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", reason: "", message: "", consent: false, website: "" },
    mode: "onTouched",
  })

  const message = useWatch({ control, name: "message" })

  // Los avisos de validación llegan como claves del diccionario
  const tError = (text?: string) => (text === undefined ? undefined : isKey(text) ? t(text) : text)

  async function onSubmit(values: ContactValues) {
    setSendError(null)

    // Los robots rellenan el campo trampa: se les responde «ok» sin enviar nada
    if (values.website) {
      setSent(true)
      return
    }
    if (Date.now() < cooldownUntil) {
      setSendError("contact.cooldown")
      return
    }

    try {
      await sendContactMessage(values)
      setCooldownUntil(Date.now() + COOLDOWN_MS)
      reset()
      setSent(true)
    } catch (e) {
      setSendError(e instanceof ContactSendError ? e.key : "contact.sendFailed")
    }
  }

  if (sent) {
    return (
      <motion.div
        role="status"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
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
          onClick={() => setSent(false)}
          className="mt-5 border border-foreground px-5 py-2 font-display text-base font-bold uppercase italic tracking-wide transition-colors hover:bg-foreground hover:text-background"
        >
          {t("contact.sendAnother")}
        </button>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="contact-name" label={t("contact.name")} error={tError(errors.name?.message)}>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            className={inputClass(Boolean(errors.name))}
            {...register("name")}
          />
        </Field>

        <Field id="contact-email" label={t("contact.email")} error={tError(errors.email?.message)}>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            className={inputClass(Boolean(errors.email))}
            {...register("email")}
          />
        </Field>
      </div>

      <Field id="contact-reason" label={t("contact.reason")} error={tError(errors.reason?.message)}>
        <select
          id="contact-reason"
          aria-invalid={Boolean(errors.reason)}
          aria-describedby={errors.reason ? "contact-reason-error" : undefined}
          className={inputClass(Boolean(errors.reason))}
          {...register("reason")}
        >
          <option value="">{t("contact.reasonPlaceholder")}</option>
          {contactReasons.map((r) => (
            // El valor que se envía sigue siendo el de siempre; lo que cambia es el texto que se ve
            <option key={r} value={r}>
              {t(contactReasonKeys[r], { name: site.name })}
            </option>
          ))}
        </select>
      </Field>

      <Field id="contact-message" label={t("contact.message")} error={tError(errors.message?.message)}>
        <textarea
          id="contact-message"
          rows={7}
          maxLength={MESSAGE_MAX}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          className={inputClass(Boolean(errors.message))}
          {...register("message")}
        />
        <p className="mt-1 text-right text-xs text-muted-foreground">
          {message?.length ?? 0}/{MESSAGE_MAX}
        </p>
      </Field>

      {/* Campo trampa: oculto para las personas */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>
          {t("contact.honeypot")}
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? "contact-consent-error" : undefined}
            className="mt-0.5 size-4 shrink-0 accent-azul"
            {...register("consent")}
          />
          <span>
            {t("contact.consentA")}{" "}
            <Link to="/privacidad" className="text-azul underline">
              {t("contact.consentLink")}
            </Link>{" "}
            {t("contact.consentB", { name: site.name })}
          </span>
        </label>
        {errors.consent && (
          <p id="contact-consent-error" role="alert" className="mt-1 text-sm text-destructive">
            {tError(errors.consent.message)}
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          <strong>{t("contact.legalControllerLabel")}</strong> {site.owner}.{" "}
          <strong>{t("contact.legalPurposeLabel")}</strong> {t("contact.legalPurpose")}{" "}
          <strong>{t("contact.legalBasisLabel")}</strong> {t("contact.legalBasis")}{" "}
          <strong>{t("contact.legalRecipientsLabel")}</strong> {t("contact.legalRecipients")}{" "}
          <strong>{t("contact.legalRightsLabel")}</strong> {t("contact.legalRights")}
        </p>
      </div>

      {sendError && (
        <p role="alert" className="text-sm text-destructive">
          {t(sendError)}{" "}
          <a href={`mailto:${site.email}`} className="underline">
            {site.email}
          </a>
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-2 bg-brand px-6 py-2.5 font-display text-lg font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send size={18} aria-hidden="true" />
        {isSubmitting ? t("contact.sending") : t("contact.send")}
      </button>
    </form>
  )
}