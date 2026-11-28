interface Propiedades {
  origen: string
  alt: string
  focoX: number
  focoY: number
  variante: "card" | "hero"
  className?: string
}

const limitar = (n: number) => (Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50)

export default function Portada({ origen, alt, focoX, focoY, variante, className = "" }: Propiedades) {
  // Mismas proporciones para todas las portadas: se recortan, no se deforman
  const proporcion = variante === "card" ? "aspect-video" : "aspect-video md:aspect-[2/1]"

  return (
    <img
      src={origen}
      alt={alt}
      loading={variante === "card" ? "lazy" : undefined}
      decoding="async"
      className={`${proporcion} w-full object-cover ${className}`}
      style={{ objectPosition: `${limitar(focoX)}% ${limitar(focoY)}%` }}
    />
  )
}