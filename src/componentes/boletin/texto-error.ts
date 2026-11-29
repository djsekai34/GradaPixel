import type { Clave } from "@/biblioteca/diccionario"
import { ErrorBoletin } from "@/biblioteca/boletin"

// El texto de un error en el idioma elegido. Si lo manda el servidor, se ve tal cual.
export function textoError(error: unknown, t: (key: Clave) => string, alternativa: Clave): string {
  if (error instanceof ErrorBoletin) return error.key ? t(error.key) : error.message
  return t(alternativa)
}