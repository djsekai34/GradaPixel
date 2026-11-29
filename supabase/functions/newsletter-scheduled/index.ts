import { createClient } from "jsr:@supabase/supabase-js@2"
import { entorno } from "../_compartido/configuracion.ts"
import { avisarArticulo } from "../_compartido/avisos.ts"

const admin = createClient(entorno.supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
})

const SECRETO_CRON = (Deno.env.get("CRON_SECRET") ?? "").trim()
const MAXIMO_POR_EJECUCION = 2 // artículos por ejecución, para no pasarse del tiempo de la función

function igualSeguro(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  if (x.length !== y.length) return false
  let diferencia = 0
  for (let i = 0; i < x.length; i++) diferencia |= x[i] ^ y[i]
  return diferencia === 0
}

// Lo llama la base de datos cada 5 minutos. Avisa de los artículos ya publicados
// que se programaron con la casilla «Avisar a los suscriptores».
Deno.serve(async (peticion) => {
  if (peticion.method !== "POST") return new Response("Método no permitido", { status: 405 })

  const recibido = (peticion.headers.get("x-cron-secret") ?? "").trim()
  if (!SECRETO_CRON || !igualSeguro(recibido, SECRETO_CRON)) {
    return new Response("No autorizado", { status: 401 })
  }

  try {
    const { data: datos, error } = await admin
      .from("articles")
      .select("id,slug")
      .eq("status", "published")
      .eq("newsletter_auto", true)
      .is("newsletter_sent_at", null)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: true })
      .limit(MAXIMO_POR_EJECUCION)
    if (error) throw error

    const procesado: Record<string, unknown>[] = []
    for (const articulo of datos ?? []) {
      const resultado = await avisarArticulo(admin, articulo.id)

      // Pase lo que pase, se deja de intentar solo. Si falló, se reintenta a mano desde el editor.
      await admin.from("articles").update({ newsletter_auto: false }).eq("id", articulo.id)

      if (resultado.ok) {
        procesado.push({ slug: articulo.slug, sent: resultado.sent, failed: resultado.failed })
      } else {
        console.error(`Aviso automático fallido (${articulo.slug}): ${resultado.error}`)
        procesado.push({ slug: articulo.slug, error: resultado.error })
      }
    }

    return new Response(JSON.stringify({ ok: true, processed: procesado }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (e) {
    console.error(e)
    return new Response("Error", { status: 500 })
  }
})