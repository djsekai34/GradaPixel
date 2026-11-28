import { useRef } from "react"
import { useMutation } from "@tanstack/react-query"
import { mensajeError, subirMultimedia } from "@/biblioteca/api"
import { claseBoton } from "./estilos"

const TIPOS_ACEPTADOS = {
  image: "image/jpeg,image/png,image/webp",
  video: "video/mp4,video/webm",
}

export default function SubidaMultimedia({
  clase,
  alSubirArchivo,
}: {
  clase: "image" | "video"
  alSubirArchivo: (url: string) => void
}) {
  const refEntrada = useRef<HTMLInputElement>(null)

  const mutacion = useMutation({
    mutationFn: (archivo: File) => subirMultimedia(archivo, clase),
    onSuccess: (url) => alSubirArchivo(url),
  })

  return (
    <div>
      <input
        ref={refEntrada}
        type="file"
        accept={TIPOS_ACEPTADOS[clase]}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ""
          if (archivo) mutacion.mutate(archivo)
        }}
      />
      <button
        type="button"
        disabled={mutacion.isPending}
        onClick={() => refEntrada.current?.click()}
        className={claseBoton}
      >
        {mutacion.isPending
          ? "Subiendo…"
          : clase === "image"
            ? "Subir imagen"
            : "Subir vídeo"}
      </button>
      <p className="mt-1 text-xs text-muted-foreground">
        {clase === "image"
          ? "JPG, PNG o WebP, máximo 10 MB."
          : "MP4 o WebM, máximo 50 MB."}
      </p>
      {mutacion.isError && (
        <p role="alert" className="mt-1 text-sm text-destructive">
          {mensajeError(mutacion.error)}
        </p>
      )}
    </div>
  )
}