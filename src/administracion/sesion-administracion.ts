import { useEffect, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "@/biblioteca/supabase"

// undefined = comprobando, null = sin sesión
export function useSesion(): Session | null | undefined {
  const [sesion, establecerSesion] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return

    void supabase.auth.getSession().then(({ data: datos }) => establecerSesion(datos.session))
    const { data: datos } = supabase.auth.onAuthStateChange((_evento, s) => establecerSesion(s))
    return () => datos.subscription.unsubscribe()
  }, [])

  return sesion
}