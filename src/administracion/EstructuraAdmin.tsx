import { Link, NavLink, Outlet, useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/biblioteca/supabase"
import Logo from "@/componentes/estructura/Logo"
import { claseBoton } from "./estilos"

const claseNavegacion = ({ isActive: esActivo }: { isActive: boolean }) =>
  `font-display text-lg font-bold italic uppercase tracking-wide ${
    esActivo ? "text-azul" : "text-muted-foreground hover:text-foreground"
  }`

export default function EstructuraAdmin() {
  const navegar = useNavigate()
  const clienteConsulta = useQueryClient()

  async function cerrarSesion() {
    await supabase?.auth.signOut()
    clienteConsulta.clear()
    navegar("/admin/login", { replace: true })
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <meta name="robots" content="noindex, nofollow" />
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link to="/admin" aria-label="Panel de administración">
            <Logo className="h-12 w-auto" />
          </Link>
          <nav aria-label="Administración" className="flex gap-5">
            <NavLink to="/admin" end className={claseNavegacion}>
              Artículos
            </NavLink>
            <NavLink to="/admin/secciones" className={claseNavegacion}>
              Secciones
            </NavLink>
             <NavLink to="/admin/iconos" className={claseNavegacion}>
              Iconos
            </NavLink>
              <NavLink to="/admin/alineaciones" className={claseNavegacion}>
              Alineaciones
            </NavLink>
                        <NavLink to="/admin/parrillas" className={claseNavegacion}>
              Parrillas F1
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link to="/" className="text-sm text-muted-foreground underline hover:text-foreground">
              Ver la web
            </Link>
            <button type="button" onClick={() => void cerrarSesion()} className={claseBoton}>
              Salir
            </button>
          </div>
        </div>
        <div className="h-1 bg-brand" />
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </div>
    </div>
  )
}