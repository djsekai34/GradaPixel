import { useQuery } from "@tanstack/react-query"
import { obtenerPilotos, obtenerParrillasGuardadas } from "@/biblioteca/almacen-parrilla"

export function usePilotos() {
  return useQuery({ queryKey: ["f1-drivers"], queryFn: obtenerPilotos })
}

export function useParrillasGuardadas() {
  return useQuery({ queryKey: ["saved-grids"], queryFn: obtenerParrillasGuardadas })
}