import { urlDatosIconoSeguro } from "@/biblioteca/iconos-credito"

// Pinta la forma del icono con el color del texto (currentColor):
// blanco con el modo oscuro y negro con el modo claro, sea cual sea el color de la imagen original.
export default function MascaraIcono({ urlDatos, className = "size-4" }: { urlDatos: string; className?: string }) {
  const seguro = urlDatosIconoSeguro(urlDatos)
  if (!seguro) return null

  const imagen = `url("${seguro}")`
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        WebkitMaskImage: imagen,
        maskImage: imagen,
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
    />
  )
}