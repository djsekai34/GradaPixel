import { useRef, useState } from "react"
import { Link as LinkIcon, Search, X } from "lucide-react"
import type { ModoPreparacion } from "@/biblioteca/preparacion-imagen"
import { importarImagen, buscarJugadores, subirFoto, type CoincidenciaJugador } from "@/biblioteca/api-alineacion"
import { claseBoton, claseBotonPeligro, claseEntrada } from "./estilos"

interface Propiedades {
  etiqueta: string // para accesibilidad, por ejemplo «Foto del jugador 3»
  valor: string
  // Un solo aviso con la foto y, si viene de la búsqueda, los datos del jugador
  alCambiar: (url: string, coincidencia?: CoincidenciaJugador) => void
  forma?: "round" | "square"
  nombreBusqueda?: string // si se da, aparece «Buscar foto»
}

type Ocupado = null | "upload" | "link" | "search" | "import"

export default function CampoFoto({ etiqueta, valor, alCambiar, forma = "round", nombreBusqueda }: Propiedades) {
  const refArchivo = useRef<HTMLInputElement>(null)
  const [ocupado, establecerOcupado] = useState<Ocupado>(null)
  const [mensaje, establecerMensaje] = useState<string | null>(null)
  const [mostrarEnlace, establecerMostrarEnlace] = useState(false)
  const [enlace, establecerEnlace] = useState("")
  const [coincidencias, establecerCoincidencias] = useState<CoincidenciaJugador[] | null>(null)

  // Las caras se recortan a cabeza y hombros; los escudos solo se reducen
  const modo: ModoPreparacion = forma === "round" ? "face" : "crest"

  const claseMiniatura =
    forma === "round"
      ? "size-11 shrink-0 rounded-full border border-border object-cover"
      : "size-11 shrink-0 border border-border bg-muted object-contain p-0.5"

  async function alArchivo(archivo: File | undefined) {
    if (!archivo) return
    establecerOcupado("upload")
    establecerMensaje(null)
    try {
      alCambiar(await subirFoto(archivo, modo))
    } catch (e) {
      establecerMensaje(e instanceof Error ? e.message : "No se ha podido subir la foto.")
    } finally {
      establecerOcupado(null)
    }
  }

  async function usarEnlace() {
    const url = enlace.trim()
    if (!/^https:\/\//i.test(url)) {
      establecerMensaje("El enlace tiene que empezar por https://")
      return
    }
    establecerOcupado("link")
    establecerMensaje(null)
    try {
      alCambiar(await importarImagen(url, modo))
      establecerEnlace("")
      establecerMostrarEnlace(false)
    } catch (e) {
      establecerMensaje(e instanceof Error ? e.message : "No se ha podido usar ese enlace.")
    } finally {
      establecerOcupado(null)
    }
  }

  async function buscarFoto() {
    const nombre = (nombreBusqueda ?? "").trim()
    if (nombre.length < 2) {
      establecerMensaje("Escribe primero el nombre (al menos 2 letras).")
      return
    }
    establecerOcupado("search")
    establecerMensaje(null)
    establecerCoincidencias(null)
    try {
      const encontrado = await buscarJugadores(nombre)
      establecerCoincidencias(encontrado)
      if (encontrado.length === 0) {
        establecerMensaje("No hay fotos para ese nombre. Prueba con el apellido, o sube o pega la foto tú.")
      }
    } catch (e) {
      establecerMensaje(e instanceof Error ? e.message : "No se ha podido buscar.")
    } finally {
      establecerOcupado(null)
    }
  }

  async function elegirCoincidencia(coincidencia: CoincidenciaJugador, url: string) {
    establecerOcupado("import")
    establecerMensaje(null)
    try {
      alCambiar(await importarImagen(url, "face"), coincidencia)
      establecerCoincidencias(null)
    } catch (e) {
      establecerMensaje(e instanceof Error ? e.message : "No se ha podido importar la foto.")
    } finally {
      establecerOcupado(null)
    }
  }

  const trabajando = ocupado !== null

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {valor ? (
          <img src={valor} alt="" className={claseMiniatura} />
        ) : (
          <span
            aria-hidden="true"
            className={`${claseMiniatura} inline-flex items-center justify-center border-dashed text-[0.65rem] text-muted-foreground`}
          >
            Sin foto
          </span>
        )}

        <input
          ref={refArchivo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const archivo = e.target.files?.[0]
            e.target.value = ""
            void alArchivo(archivo)
          }}
        />
        <button
          type="button"
          disabled={trabajando}
          aria-label={`Subir ${etiqueta.toLowerCase()}`}
          onClick={() => refArchivo.current?.click()}
          className={claseBoton}
        >
          {ocupado === "upload" ? "Procesando…" : "Subir"}
        </button>
        <button
          type="button"
          disabled={trabajando}
          aria-expanded={mostrarEnlace}
          aria-label={`Pegar el enlace de ${etiqueta.toLowerCase()}`}
          onClick={() => establecerMostrarEnlace((s) => !s)}
          className={`${claseBoton} inline-flex items-center gap-1.5`}
        >
          <LinkIcon size={14} aria-hidden="true" />
          Enlace
        </button>
        {nombreBusqueda !== undefined && (
          <button
            type="button"
            disabled={trabajando}
            aria-label={`Buscar ${etiqueta.toLowerCase()}`}
            onClick={() => void buscarFoto()}
            className={`${claseBoton} inline-flex items-center gap-1.5`}
          >
            <Search size={14} aria-hidden="true" />
            {ocupado === "search" ? "Buscando…" : "Buscar"}
          </button>
        )}
        {valor && (
          <button
            type="button"
            disabled={trabajando}
            aria-label={`Quitar ${etiqueta.toLowerCase()}`}
            onClick={() => alCambiar("")}
            className={claseBotonPeligro}
          >
            Quitar
          </button>
        )}
      </div>

      {mostrarEnlace && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label={`Enlace de ${etiqueta.toLowerCase()}`}
            value={enlace}
            placeholder="https://…/foto.png"
            onChange={(e) => establecerEnlace(e.target.value)}
            onKeyDown={(e) => {
              // Intro usa el enlace, y no guarda todo el artículo
              if (e.key === "Enter") {
                e.preventDefault()
                void usarEnlace()
              }
            }}
            className={`${claseEntrada} min-w-56 flex-1`}
          />
          <button type="button" disabled={trabajando} onClick={() => void usarEnlace()} className={claseBoton}>
            {ocupado === "link" ? "Procesando…" : "Usar enlace"}
          </button>
        </div>
      )}

      {ocupado === "import" && (
        <p role="status" className="text-xs text-muted-foreground">
          Descargando y preparando la foto…
        </p>
      )}
      {mensaje && (
        <p role="alert" className="text-xs text-destructive">
          {mensaje}
        </p>
      )}

      {coincidencias && coincidencias.length > 0 && (
        <div className="border border-border p-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">Elige una foto</p>
            <button
              type="button"
              onClick={() => establecerCoincidencias(null)}
              aria-label="Cerrar la búsqueda de fotos"
              className="inline-flex size-8 items-center justify-center border border-border hover:border-foreground"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-2 space-y-2">
            {coincidencias.map((coincidencia) => (
              <li key={coincidencia.id || coincidencia.name} className="flex flex-wrap items-center gap-3 border border-border p-2">
                <div className="min-w-40 flex-1 text-sm">
                  <p className="font-bold">{coincidencia.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[coincidencia.team, coincidencia.position, coincidencia.sport].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {[
                  { url: coincidencia.cutout, label: "Recorte" },
                  { url: coincidencia.thumb, label: "Foto" },
                ].map(
                  (opcion) =>
                    opcion.url && (
                      <button
                        key={opcion.label}
                        type="button"
                        disabled={trabajando}
                        onClick={() => void elegirCoincidencia(coincidencia, opcion.url as string)}
                        aria-label={`Usar ${opcion.label.toLowerCase()} de ${coincidencia.name}`}
                        className="border border-border p-1 text-center text-xs transition-colors hover:border-azul disabled:opacity-50"
                      >
                        <img
                          src={opcion.url}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="mx-auto h-16 w-16 bg-[#0a2a52] object-cover"
                        />
                        {opcion.label}
                      </button>
                    )
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}