import { Route, Routes } from "react-router-dom"
import MensajePagina from "@/componentes/estructura/MensajePagina"
import EstructuraAdmin from "./EstructuraAdmin"
import PaginaEditorArticulo from "./PaginaEditorArticulo"
import AdminArticulos from "./AdminArticulos"
import AdminIconos from "./AdminIconos"
import AdminAlineaciones from "./AdminAlineaciones"
import PaginaInicioDeSesion from "./PaginaInicioDeSesion"
import RequiereAdmin from "./RequiereAdmin"
import AdminSecciones from "./AdminSecciones"
import AdminParrillas from "./AdminParrillas"

export default function RutasAdmin() {
  return (
    <Routes>
      <Route path="login" element={<PaginaInicioDeSesion />} />
      <Route element={<RequiereAdmin />}>
        <Route element={<EstructuraAdmin />}>
          <Route index element={<AdminArticulos />} />
          <Route path="articulos/nuevo" element={<PaginaEditorArticulo />} />
          <Route path="articulos/:id" element={<PaginaEditorArticulo />} />
          <Route path="secciones" element={<AdminSecciones />} />
          <Route path="iconos" element={<AdminIconos />} />
          <Route path="alineaciones" element={<AdminAlineaciones />} />
                    <Route path="parrillas" element={<AdminParrillas />} />
          <Route path="*" element={<MensajePagina titulo="No encontrado" />} />
        </Route>
      </Route>
    </Routes>
  )
}