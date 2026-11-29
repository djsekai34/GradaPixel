import { useEffect, useRef } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import { useCategorias } from "@/biblioteca/consultas"
import { AnimatedThemeToggler } from "@/componentes/ui/animated-theme-toggler"
import Logo from "./Logo"
import BotonBusqueda from "@/componentes/buscador/BotonBusqueda"
import AlternanciaIdioma from "@/componentes/idioma/AlternanciaIdioma"

export default function Cabecera() {
  const { data: datos } = useCategorias()
  const categorias = datos ?? []
  const { pathname: rutaActual } = useLocation()
  const refDesplazador = useRef<HTMLDivElement>(null)

  // En el móvil el menú se desliza: la sección actual se centra sola
  useEffect(() => {
    const desplazador = refDesplazador.current
    const activo = desplazador?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!desplazador || !activo) return

    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    desplazador.scrollTo({
      left: activo.offsetLeft - (desplazador.clientWidth - activo.offsetWidth) / 2,
      behavior: reducirMovimiento ? "auto" : "smooth",
    })
  }, [rutaActual, categorias.length])

  return (
    <header className="border-b border-border bg-background text-foreground">
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-4">
        <AnimatedThemeToggler className="absolute right-4 top-4 text-foreground" />
        <BotonBusqueda className="absolute left-4 top-4" />
                <AlternanciaIdioma className="absolute right-16 top-4" />
        <Link to="/" aria-label="Grada Pixel, inicio">
          <Logo className="h-16 w-auto md:h-24" />
        </Link>

        <nav
          aria-label="Secciones"
          className="relative -mx-4 w-[calc(100%+2rem)] md:mx-0 md:w-full"
        >
          <div
            ref={refDesplazador}
            className="relative overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <ul className="mx-auto flex w-max items-center gap-x-6 px-6 md:w-auto md:flex-wrap md:justify-center md:gap-y-1 md:px-0">
              {categorias.map((c) => (
                <li key={c.slug} className="shrink-0">
                  <NavLink
                    to={`/categoria/${c.slug}`}
                    className={({ isActive: esActivo }) =>
                      `block whitespace-nowrap py-2 font-display text-lg font-bold italic uppercase tracking-wide ${
                        esActivo ? "text-azul" : "text-muted-foreground hover:text-foreground"
                      }`
                    }
                  >
                    {c.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Degradados de los bordes: avisan de que se puede deslizar (solo en móvil) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-linear-to-r from-background to-transparent md:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-linear-to-l from-background to-transparent md:hidden"
          />
        </nav>
      </div>
      <div className="h-1 bg-brand" />
    </header>
  )
}