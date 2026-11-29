import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/biblioteca/supabase"
import Logo from "@/componentes/estructura/Logo"
import { claseEntrada, claseBotonPrincipal } from "./estilos"

export default function PaginaInicioDeSesion() {
  const navegar = useNavigate()
  const [correo, establecerCorreo] = useState("")
  const [contrasena, establecerContrasena] = useState("")
  const [error, establecerError] = useState<string | null>(null)
  const [cargando, establecerCargando] = useState(false)

  async function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase) {
      establecerError("Supabase no está configurado.")
      return
    }
    establecerCargando(true)
    establecerError(null)

    const { error: errorAutenticacion } = await supabase.auth.signInWithPassword({
      email: correo.trim(),
      password: contrasena,
    })
    establecerCargando(false)

    if (errorAutenticacion) {
      establecerError("Correo o contraseña incorrectos.")
      return
    }
    navegar("/admin", { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <title>Acceso | Grada Pixel</title>
      <meta name="robots" content="noindex, nofollow" />

      <div className="flex justify-center">
        <Logo className="h-24 w-auto" />
      </div>
      <h1 className="mt-6 text-center font-display text-3xl font-bold italic uppercase">
        Panel de <span className="text-azul">administración</span>
      </h1>

      <form onSubmit={alEnviar} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-bold">
            Correo
          </label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={correo}
            onChange={(e) => establecerCorreo(e.target.value)}
            className={claseEntrada}
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-bold">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={contrasena}
            onChange={(e) => establecerContrasena(e.target.value)}
            className={claseEntrada}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <button type="submit" disabled={cargando} className={`${claseBotonPrincipal} w-full`}>
          {cargando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  )
}