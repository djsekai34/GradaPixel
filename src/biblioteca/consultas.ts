import { useQuery } from "@tanstack/react-query"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { obtenerArticuloPorSlug, obtenerCategorias, obtenerArticulosPublicados } from "@/biblioteca/api"
import { obtenerIconosCredito } from "@/biblioteca/iconos-credito"
import { obtenerTraduccionArticulo, obtenerResumenesTraduccion } from "@/biblioteca/traducciones"

export function useCategorias() {
  const { lang: idioma } = useIdioma()
  return useQuery({
    queryKey: ["categories"],
    queryFn: obtenerCategorias,
    staleTime: 5 * 60_000,
    // En inglés, cada sección usa su nombre en inglés (si todavía no lo tiene, el de siempre)
    select: (listaCategorias) =>
      idioma === "en" ? listaCategorias.map((c) => ({ ...c, name: c.nameEn?.trim() || c.name })) : listaCategorias,
  })
}

export function useArticulos() {
  return useQuery({
    queryKey: ["articles"],
    queryFn: obtenerArticulosPublicados,
    staleTime: 15_000,
  })
}

export function useArticulo(slug: string) {
  return useQuery({
    queryKey: ["article", slug],
    queryFn: () => obtenerArticuloPorSlug(slug),
    enabled: slug.length > 0,
  })
}

// Los iconos propios solo se piden cuando hace falta (un crédito que usa uno)
export function useIconosCredito(habilitado = true) {
  return useQuery({
    queryKey: ["credit-icons"],
    queryFn: obtenerIconosCredito,
    staleTime: 5 * 60_000,
    enabled: habilitado,
  })
}

// Títulos y resúmenes en inglés: solo se piden si el visitante ha elegido el inglés
export function useTraduccionesResumen() {
  const { lang: idioma } = useIdioma()
  return useQuery({
    queryKey: ["translations-summary"],
    queryFn: obtenerResumenesTraduccion,
    enabled: idioma === "en",
    staleTime: 60_000,
  })
}

export function useTraduccionArticulo(idArticulo: string, habilitado: boolean) {
  return useQuery({
    queryKey: ["article-translation", idArticulo],
    queryFn: () => obtenerTraduccionArticulo(idArticulo),
    enabled: habilitado,
    staleTime: 60_000,
  })
}