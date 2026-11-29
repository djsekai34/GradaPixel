import { lazy, Suspense } from "react"
import { Routes, Route } from "react-router-dom"
import Estructura from "@/componentes/estructura/Estructura"
import MensajePagina from "@/componentes/estructura/MensajePagina"
import Inicio from "@/paginas/PaginaInicio"
import PaginaArticulo from "@/paginas/PaginaArticulo"
import PaginaCategoria from "@/paginas/PaginaCategoria"
import PaginaCookies from "@/paginas/PaginaCookies"
import PaginaPrivacidad from "@/paginas/PaginaPrivacidad"
import PaginaTerminos from "@/paginas/PaginaTerminos"
import PaginaContacto from "@/paginas/PaginaContacto"
import PaginaBoletin from "@/paginas/PaginaBoletin"
import PaginaTokenBoletin from "@/paginas/PaginaTokenBoletin"
import PaginaNoEncontrada from "@/paginas/PaginaNoEncontrada"

// El panel de administración y la vista previa se cargan aparte:
// los lectores no descargan ese código.
const RutasAdmin = lazy(() => import("@/administracion/RutasAdmin"))
const PaginaVistaPreviaArticulo = lazy(() => import("@/administracion/PaginaVistaPreviaArticulo"))

export default function Aplicacion() {
  return (
    <Routes>
      <Route element={<Estructura />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/articulo/:slug" element={<PaginaArticulo />} />
        <Route path="/categoria/:slug" element={<PaginaCategoria />} />
        <Route path="/cookies" element={<PaginaCookies />} />
        <Route path="/privacidad" element={<PaginaPrivacidad />} />
        <Route path="/terminos" element={<PaginaTerminos />} />
        <Route path="/contacto" element={<PaginaContacto />} />
        <Route path="/newsletter" element={<PaginaBoletin />} />
        <Route
          path="/newsletter/confirmar"
          element={<PaginaTokenBoletin modo="confirm" />}
        />
        <Route
          path="/newsletter/baja"
          element={<PaginaTokenBoletin modo="unsubscribe" />}
        />
        <Route
          path="/vista-previa"
          element={
            <Suspense fallback={<MensajePagina titulo="Cargando…" />}>
              <PaginaVistaPreviaArticulo />
            </Suspense>
          }
        />

        {/* Última ruta pública: página no encontrada */}
        <Route path="*" element={<PaginaNoEncontrada />} />
      </Route>

      {/* Panel de administración independiente */}
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<MensajePagina titulo="Cargando…" />}>
            <RutasAdmin />
          </Suspense>
        }
      />
    </Routes>
  )
}