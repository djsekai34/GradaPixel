import { useQuery } from "@tanstack/react-query"
import { obtenerPlantilla, obtenerAlineacionesGuardadas, obtenerEquipos } from "@/biblioteca/almacen-alineacion"

export function useEquipos() {
  return useQuery({ queryKey: ["lineup-teams"], queryFn: obtenerEquipos })
}

export function usePlantilla(idEquipo: string) {
  return useQuery({
    queryKey: ["lineup-roster", idEquipo],
    queryFn: () => obtenerPlantilla(idEquipo),
    enabled: idEquipo !== "",
  })
}

export function useAlineacionesGuardadas() {
  return useQuery({ queryKey: ["saved-lineups"], queryFn: obtenerAlineacionesGuardadas })
}