import emailjs, { EmailJSResponseStatus } from "@emailjs/browser"
import { z } from "zod"
import type { Clave } from "@/biblioteca/diccionario"

// El valor que se envía por correo es siempre el de esta lista (en español):
// así tu plantilla de EmailJS y el asunto de tus correos no cambian, esté la web en el idioma que esté.
export const motivosContacto = [
  "Tengo una noticia o una pista",
  "Quiero corregir un error",
  "Quiero colaborar con Grada Pixel",
  "Publicidad y colaboraciones comerciales",
  "Otro motivo",
] as const

export type MotivoContacto = (typeof motivosContacto)[number]

// Cómo se muestra cada motivo al visitante (en su idioma)
export const clavesMotivoContacto: Record<MotivoContacto, Clave> = {
  "Tengo una noticia o una pista": "contact.reason.news",
  "Quiero corregir un error": "contact.reason.fix",
  "Quiero colaborar con Grada Pixel": "contact.reason.collab",
  "Publicidad y colaboraciones comerciales": "contact.reason.ads",
  "Otro motivo": "contact.reason.other",
}

// Los avisos de error son claves del diccionario: el formulario las traduce al mostrarlas
const k = (key: Clave): Clave => key

export const esquemaContacto = z.object({
  name: z.string().trim().min(2, k("contact.err.name")).max(80, k("contact.err.nameMax")),
  email: z
    .string()
    .trim()
    .min(1, k("contact.err.emailRequired"))
    .email(k("contact.err.emailInvalid"))
    .max(254, k("contact.err.emailLong")),
  reason: z
    .string()
    .refine((v) => (motivosContacto as readonly string[]).includes(v), k("contact.err.reason")),
  message: z
    .string()
    .trim()
    .min(10, k("contact.err.messageMin"))
    .max(2000, k("contact.err.messageMax")),
  consent: z.boolean().refine((v) => v === true, k("contact.err.consent")),
  website: z.string().optional(), // campo trampa para robots: las personas no lo ven
})

export type ValoresContacto = z.infer<typeof esquemaContacto>

const ID_SERVICIO = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined
const ID_MODELO = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined
const CLAVE_PUBLICA = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined

// Si faltan las claves, la web sigue funcionando y la página de contacto enseña el correo
export const contactoHabilitado = Boolean(ID_SERVICIO && ID_MODELO && CLAVE_PUBLICA)

// Un fallo del envío que lleva la clave de su mensaje, para traducirlo al enseñarlo
export class ErrorEnvioContacto extends Error {
  key: Clave
  constructor(key: Clave) {
    super(key)
    this.key = key
  }
}

export async function enviarMensajeContacto(valores: ValoresContacto): Promise<void> {
  if (!ID_SERVICIO || !ID_MODELO || !CLAVE_PUBLICA) {
    throw new ErrorEnvioContacto("contact.err.unavailable")
  }

  try {
    await emailjs.send(
      ID_SERVICIO,
      ID_MODELO,
      {
        from_name: valores.name,
        reply_to: valores.email,
        subject: valores.reason,
        message: valores.message,
      },
      { publicKey: CLAVE_PUBLICA, blockHeadless: true }
    )
  } catch (e) {
    if (e instanceof EmailJSResponseStatus) {
      if (e.status === 429) throw new ErrorEnvioContacto("contact.err.rate")
      if (e.status === 451) throw new ErrorEnvioContacto("contact.err.browser")
    }
    throw new ErrorEnvioContacto("contact.sendFailed")
  }
}