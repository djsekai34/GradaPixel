import { Navigate, Outlet } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/biblioteca/supabase"
import { comprobarSiEsAdmin } from "@/biblioteca/api"
import MensajePagina from "@/componentes/estructura/MensajePagina"
import { useSesion } from "./sesion-administracion"
import { claseBoton } from "./estilos"

export default function RequiereAdmin() {
  const sesion = useSesion()
  const consultaAdmin = useQuery({
    queryKey: ["is-admin", sesion?.user.id],
    queryFn: comprobarSiEsAdmin,
    enabled: Boolean(sesion),
  })

  if (sesion === undefined) return <MensajePagina titulo="Cargando…" />
  if (sesion === null) return <Navigate to="/admin/login" replace />
  if (consultaAdmin.isPending) return <MensajePagina titulo="Comprobando acceso…" />

  if (consultaAdmin.isError || !consultaAdmin.data) {
    return (
      <MensajePagina titulo="Sin acceso">
        <p>Esta cuenta no tiene permisos de administrador.</p>
        <button
          type="button"
          className={`${claseBoton} mt-6`}
          onClick={() => {
            void supabase?.auth.signOut()
          }}
        >
          Cerrar sesión
        </button>
      </MensajePagina>
    )
  }

  return <Outlet />
}