import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { optimizarImagenAlmacenada } from "@/biblioteca/api-alineacion"
import { guardarJugadorPlantilla, type JugadorPlantilla } from "@/biblioteca/almacen-alineacion"
import { claseBoton } from "./estilos"

export default function MejorarFotosPlantilla({
  idEquipo,
  jugadores,
}: {
  idEquipo: string
  jugadores: JugadorPlantilla[]
}) {
  const clienteConsulta = useQueryClient()
  const [situacion, establecerSituacion] = useState<{ running: boolean; done: number; total: number; improved: number; failed: number } | null>(null)

  const conFoto = jugadores.filter((p) => p.photo)

  async function ejecutar() {
    let mejorado = 0
    let fallido = 0
    establecerSituacion({ running: true, done: 0, total: conFoto.length, improved: mejorado, failed: fallido })

    for (let i = 0; i < conFoto.length; i++) {
      const p = conFoto[i]
      try {
        const siguiente = await optimizarImagenAlmacenada(p.photo, "face")
        if (siguiente) {
          await guardarJugadorPlantilla(idEquipo, { name: p.name, number: p.number, photo: siguiente })
          mejorado++
        }
      } catch {
        fallido++
      }
      establecerSituacion({ running: true, done: i + 1, total: conFoto.length, improved: mejorado, failed: fallido })
    }

    void clienteConsulta.invalidateQueries({ queryKey: ["lineup-roster", idEquipo] })
    establecerSituacion({ running: false, done: conFoto.length, total: conFoto.length, improved: mejorado, failed: fallido })
  }

  if (conFoto.length === 0) return null

  return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="text-xs text-muted-foreground">
        Si las fotos de la plantilla se ven pixeladas, puedes mejorarlas todas de una vez.
      </p>
      <button type="button" disabled={situacion?.running === true} onClick={() => void ejecutar()} className={claseBoton}>
        {situacion?.running
          ? `Mejorando ${situacion.done} de ${situacion.total}…`
          : `Mejorar las fotos de la plantilla (${conFoto.length})`}
      </button>
      {situacion && !situacion.running && (
        <p role="status" className="text-sm">
          {situacion.improved > 0 ? `${situacion.improved} fotos mejoradas.` : "Todas las fotos ya estaban bien."}
          {situacion.failed > 0 ? ` No se han podido mejorar ${situacion.failed}.` : ""}
        </p>
      )}
    </div>
  )
}