import { useRef, useState, type PointerEvent } from "react"
import { urlSeguro } from "@/biblioteca/url"
import SubidaMultimedia from "./SubidaMultimedia"
import { claseBoton, claseEntrada } from "./estilos"

export interface ValorDestacado {
  image: string // vacío = usar la portada del artículo
  focusX: number
  focusY: number
}

interface Propiedades {
  imagenPortada: string
  imagenesArticulo: { src: string; alt: string }[]
  valor: ValorDestacado
  alCambiar: (valor: ValorDestacado) => void
  esDestacado: boolean // si el artículo tiene marcada la casilla «Destacado»
}

const limitar = (n: number) => Math.min(100, Math.max(0, Math.round(n)))

// Imita el bloque destacado de la portada: foto, degradado azul y un título encima
function MuestraDestacado({
  origen,
  focoX,
  focoY,
  proporcion,
}: {
  origen: string
  focoX: number
  focoY: number
  proporcion: string
}) {
  return (
    <div className={`relative isolate flex flex-col justify-end overflow-hidden bg-brand p-3 text-white ${proporcion}`}>
      <img
        src={origen}
        alt=""
        className="absolute inset-0 -z-10 size-full object-cover"
        style={{ objectPosition: `${focoX}% ${focoY}%` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-brand via-brand/70 to-transparent"
      />
      <p className="font-display text-lg font-bold italic uppercase leading-none [text-shadow:0_2px_12px_rgb(0_0_0/0.6)] md:text-2xl">
        Así se verá el título
      </p>
    </div>
  )
}

export default function EditorPortadaDestacado({
  imagenPortada,
  imagenesArticulo,
  valor,
  alCambiar,
  esDestacado,
}: Propiedades) {
  const [propio, establecerPropio] = useState(valor.image !== "")
  const refCaja = useRef<HTMLDivElement>(null)

  const efectivo = propio && valor.image ? valor.image : imagenPortada
  const origen = urlSeguro(efectivo)

  function establecerDesdePuntero(e: PointerEvent<HTMLDivElement>) {
    const rect = refCaja.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    alCambiar({
      ...valor,
      focusX: limitar(((e.clientX - rect.left) / rect.width) * 100),
      focusY: limitar(((e.clientY - rect.top) / rect.height) * 100),
    })
  }

  // Cada imagen nueva empieza centrada
  function elegir(url: string) {
    alCambiar({ image: url, focusX: 50, focusY: 50 })
  }

  // Imágenes entre las que elegir: la portada y las del propio artículo (sin repetir)
  const opcionesElegibles: { src: string; alt: string }[] = []
  if (urlSeguro(imagenPortada)) opcionesElegibles.push({ src: imagenPortada, alt: "Portada del artículo" })
  for (const img of imagenesArticulo) {
    if (!opcionesElegibles.some((c) => c.src === img.src)) opcionesElegibles.push(img)
  }

  return (
    <fieldset className="space-y-4 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">
        Imagen del destacado (inicio)
      </legend>
      <p className="text-sm text-muted-foreground">
        Es la foto que sale detrás del título cuando este artículo es el destacado de la portada de la
        web. Es <strong>independiente</strong> de la portada del artículo: lo que cambies aquí no
        mueve nada de lo demás.
      </p>

      {!esDestacado && (
        <p role="note" className="border border-azul bg-azul/10 px-3 py-2 text-sm">
          Este artículo no tiene marcada la casilla <strong>«Destacado»</strong> (arriba, junto a la
          dirección). Mientras no la marques, esta foto no se verá en el inicio.
        </p>
      )}

      <div role="radiogroup" aria-label="Qué foto usar" className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="feature-source"
            checked={!propio}
            onChange={() => {
              establecerPropio(false)
              alCambiar({ ...valor, image: "" })
            }}
            className="size-4 accent-azul"
          />
          La misma que la portada del artículo (con su propio encuadre)
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="feature-source"
            checked={propio}
            onChange={() => establecerPropio(true)}
            className="size-4 accent-azul"
          />
          Otra imagen
        </label>
      </div>

      {propio && (
        <div className="space-y-3">
          {opcionesElegibles.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-bold">Elegir entre las imágenes de este artículo</p>
              <ul className="flex flex-wrap gap-2">
                {opcionesElegibles.map((c, i) => (
                  <li key={`${i}-${c.src}`}>
                    <button
                      type="button"
                      onClick={() => elegir(c.src)}
                      aria-label="Usar esta imagen en el destacado"
                      aria-pressed={valor.image === c.src}
                      className={`block border-2 ${
                        valor.image === c.src ? "border-azul" : "border-border hover:border-foreground"
                      }`}
                    >
                      <img src={c.src} alt="" className="h-16 w-auto" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <SubidaMultimedia clase="image" alSubirArchivo={elegir} />

          <div>
            <label htmlFor="feature-image" className="mb-1 block text-sm font-bold">
              O pega la dirección de una imagen (https://…)
            </label>
            <input
              id="feature-image"
              value={valor.image}
              onChange={(e) => alCambiar({ ...valor, image: e.target.value })}
              className={claseEntrada}
            />
          </div>
        </div>
      )}

      {!origen ? (
        <p className="text-sm text-muted-foreground">
          {propio
            ? "Elige o sube una imagen para ajustar su encuadre."
            : "Este artículo no tiene portada. Pon una portada arriba, o elige «Otra imagen»."}
        </p>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-bold">Qué parte se ve</p>
            <p className="mb-2 text-xs text-muted-foreground">
              Pulsa o arrastra sobre la imagen para marcar el punto importante. Esa parte será la que se
              vea cuando la foto se recorte en el inicio.
            </p>
            <div
              ref={refCaja}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                establecerDesdePuntero(e)
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) establecerDesdePuntero(e)
              }}
              className="relative inline-block max-w-full cursor-crosshair touch-none select-none"
            >
              <img src={origen} alt="" draggable={false} className="block h-auto max-h-72 w-auto max-w-full" />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-azul/60 shadow"
                style={{ left: `${valor.focusX}%`, top: `${valor.focusY}%` }}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="feature-x" className="mb-1 block text-sm font-bold">
                Horizontal ({valor.focusX}%)
              </label>
              <input
                id="feature-x"
                type="range"
                min={0}
                max={100}
                value={valor.focusX}
                onChange={(e) => alCambiar({ ...valor, focusX: Number(e.target.value) })}
                className="w-full accent-azul"
              />
            </div>
            <div>
              <label htmlFor="feature-y" className="mb-1 block text-sm font-bold">
                Vertical ({valor.focusY}%)
              </label>
              <input
                id="feature-y"
                type="range"
                min={0}
                max={100}
                value={valor.focusY}
                onChange={(e) => alCambiar({ ...valor, focusY: Number(e.target.value) })}
                className="w-full accent-azul"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => alCambiar({ ...valor, focusX: 50, focusY: 50 })}
            className={claseBoton}
          >
            Centrar
          </button>

          <div className="space-y-3">
            <div>
              <p className="mb-1 text-xs font-bold">Así se verá en el ordenador</p>
              <MuestraDestacado origen={origen} focoX={valor.focusX} focoY={valor.focusY} proporcion="aspect-[4/1]" />
            </div>
            <div className="max-w-xs">
              <p className="mb-1 text-xs font-bold">Así se verá en el móvil</p>
              <MuestraDestacado origen={origen} focoX={valor.focusX} focoY={valor.focusY} proporcion="aspect-[3/2]" />
            </div>
          </div>
        </div>
      )}
    </fieldset>
  )
}