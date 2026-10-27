import emailjs, { EmailJSResponseStatus } from "@emailjs/browser"
import { z } from "zod"
import type { Key } from "@/lib/i18n"

// El valor que se envía por correo es siempre el de esta lista (en español):
// así tu plantilla de EmailJS y el asunto de tus correos no cambian, esté la web en el idioma que esté.
export const contactReasons = [
  "Tengo una noticia o una pista",
  "Quiero corregir un error",
  "Quiero colaborar con Grada Pixel",
  "Publicidad y colaboraciones comerciales",
  "Otro motivo",
] as const

export type ContactReason = (typeof contactReasons)[number]

// Cómo se muestra cada motivo al visitante (en su idioma)
export const contactReasonKeys: Record<ContactReason, Key> = {
  "Tengo una noticia o una pista": "contact.reason.news",
  "Quiero corregir un error": "contact.reason.fix",
  "Quiero colaborar con Grada Pixel": "contact.reason.collab",
  "Publicidad y colaboraciones comerciales": "contact.reason.ads",
  "Otro motivo": "contact.reason.other",
}

// Los avisos de error son claves del diccionario: el formulario las traduce al mostrarlas
const k = (key: Key): Key => key

export const contactSchema = z.object({
  name: z.string().trim().min(2, k("contact.err.name")).max(80, k("contact.err.nameMax")),
  email: z
    .string()
    .trim()
    .min(1, k("contact.err.emailRequired"))
    .email(k("contact.err.emailInvalid"))
    .max(254, k("contact.err.emailLong")),
  reason: z
    .string()
    .refine((v) => (contactReasons as readonly string[]).includes(v), k("contact.err.reason")),
  message: z
    .string()
    .trim()
    .min(10, k("contact.err.messageMin"))
    .max(2000, k("contact.err.messageMax")),
  consent: z.boolean().refine((v) => v === true, k("contact.err.consent")),
  website: z.string().optional(), // campo trampa para robots: las personas no lo ven
})

export type ContactValues = z.infer<typeof contactSchema>

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined

// Si faltan las claves, la web sigue funcionando y la página de contacto enseña el correo
export const contactEnabled = Boolean(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY)

// Un fallo del envío que lleva la clave de su mensaje, para traducirlo al enseñarlo
export class ContactSendError extends Error {
  key: Key
  constructor(key: Key) {
    super(key)
    this.key = key
  }
}

export async function sendContactMessage(values: ContactValues): Promise<void> {
  if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
    throw new ContactSendError("contact.err.unavailable")
  }

  try {
    await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      {
        from_name: values.name,
        reply_to: values.email,
        subject: values.reason,
        message: values.message,
      },
      { publicKey: PUBLIC_KEY, blockHeadless: true }
    )
  } catch (e) {
    if (e instanceof EmailJSResponseStatus) {
      if (e.status === 429) throw new ContactSendError("contact.err.rate")
      if (e.status === 451) throw new ContactSendError("contact.err.browser")
    }
    throw new ContactSendError("contact.sendFailed")
  }
}