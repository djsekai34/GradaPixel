import { useEffect, useState } from "react"
import VistaArticulo from "@/componentes/articulos/VistaArticulo"
import MensajePagina from "@/componentes/estructura/MensajePagina"
import { useArticulos } from "@/biblioteca/consultas"
import { CLAVE_VISTA_PREVIA, leerVistaPrevia } from "./almacen-vista-previa"

export default function PaginaVistaPreviaArticulo() {
  const [articulo, establecerArticulo] = useState(leerVistaPrevia)
  const todos = useArticulos()

  // Si vuelves a pulsar «Vista previa» en el editor, esta pestaña se actualiza sola
  useEffect(() => {
    function alAlmacenamiento(e: StorageEvent) {
      if (e.key === CLAVE_VISTA_PREVIA || e.key === null) establecerArticulo(leerVistaPrevia())
    }
    window.addEventListener("storage", alAlmacenamiento)
    return () => window.removeEventListener("storage", alAlmacenamiento)
  }, [])

  if (!articulo) {
    return (
      <MensajePagina titulo="Nada que previsualizar">
        <title>Vista previa | Grada Pixel</title>
        <meta name="robots" content="noindex, nofollow" />
        <p>Vuelve al editor y pulsa «Vista previa».</p>
      </MensajePagina>
    )
  }

  return <VistaArticulo articulo={articulo} todos={todos.data ?? []} vistaPrevia />
}