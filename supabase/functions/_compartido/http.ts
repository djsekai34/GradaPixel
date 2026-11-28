import { entorno } from "./configuracion.ts"

export function corsPara(peticion: Request): Record<string, string> {
  const posicionesOriginales = peticion.headers.get("origin") ?? ""
  const permiso = entorno.allowedOrigins.includes(posicionesOriginales) ? posicionesOriginales : (entorno.allowedOrigins[0] ?? "")
  return {
    "Access-Control-Allow-Origin": permiso,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  }
}

export function json(cuerpo: unknown, estado: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { ...cors, "Content-Type": "application/json" },
  })
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
