import { createClient } from "jsr:@supabase/supabase-js@2"
import { entorno } from "../_compartido/configuracion.ts"
import { corsPara, json, UUID } from "../_compartido/http.ts"
import { avisarArticulo } from "../_compartido/avisos.ts"

const admin = createClient(entorno.supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
})

Deno.serve(async (peticion) => {
  const cors = corsPara(peticion)
  if (peticion.method === "OPTIONS") return new Response("ok", { headers: cors })
  if (peticion.method !== "POST") return json({ error: "Método no permitido" }, 405, cors)

  try {
    // Solo un administrador con sesión iniciada puede enviar
    const clienteUsuario = createClient(entorno.supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: peticion.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    })
    const { data: esAdmin, error: errorAdmin } = await clienteUsuario.rpc("is_admin")
    if (errorAdmin || esAdmin !== true) return json({ error: "No autorizado." }, 403, cors)

    let bruto: unknown
    try {
      bruto = await peticion.json()
    } catch {
      return json({ error: "Petición no válida." }, 400, cors)
    }
    const idArticulo =
      typeof bruto === "object" && bruto !== null ? (bruto as Record<string, unknown>).articleId : null
    if (typeof idArticulo !== "string" || !UUID.test(idArticulo)) {
      return json({ error: "Artículo no válido." }, 400, cors)
    }

    const resultado = await avisarArticulo(admin, idArticulo)
    if (!resultado.ok) return json({ error: resultado.error }, resultado.status, cors)
    return json({ ok: true, sent: resultado.sent, failed: resultado.failed }, 200, cors)
  } catch (e) {
    console.error(e)
    return json({ error: "Ha ocurrido un error. Inténtalo de nuevo." }, 500, cors)
  }
})