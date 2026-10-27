import type { Key } from "@/lib/i18n"
import { NewsletterError } from "@/lib/newsletter"

// El texto de un error en el idioma elegido. Si lo manda el servidor, se ve tal cual.
export function errorText(error: unknown, t: (key: Key) => string, fallback: Key): string {
  if (error instanceof NewsletterError) return error.key ? t(error.key) : error.message
  return t(fallback)
}