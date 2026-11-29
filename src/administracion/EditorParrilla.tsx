import { useId, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowDown, ArrowUp, Download } from "lucide-react"
import ParrillaEscalada from "@/componentes/parrilla/ParrillaEscalada"
import {
  MAXIMO_PARRILLA,
  MINIMO_PARRILLA,
  PARRILLA_W,
  pilotoVacio,
  altoParrilla,
  type DatosParrilla,
  type PilotoParrilla,
} from "@/biblioteca/parrilla"
import { usePilotos, useParrillasGuardadas } from "@/biblioteca/consultas-parrilla"
import {
  crearParrillaGuardada,
  mensajeErrorParrilla,
  guardarPiloto,
  ordenarPilotos,
  actualizarParrillaGuardada,
  type PilotoPlantilla,
} from "@/biblioteca/almacen-parrilla"
import type { CoincidenciaJugador } from "@/biblioteca/api-alineacion"
import { descargarNodoComoPng, nombreSeguroArchivo } from "@/biblioteca/exportar-alineacion"
import EncuadreCara from "./EncuadreCara"
import PanelPlantillaParrilla from "./PanelPlantillaParrilla"
import CampoFoto from "./CampoFoto"
import { claseBoton, claseEntrada, claseBotonPrincipal } from "./estilos"

interface Propiedades {
  valor: DatosParrilla
  idProcedencia: string | null // parrilla guardada de la que viene (para «Actualizar»)
  // Un solo aviso con los dos datos: así uno no pisa al otro
  alCambiar: (valor: DatosParrilla, idProcedencia: string | null) => void
}

function nombrePredeterminado(g: DatosParrilla): string {
  return [g.title.trim() || "Parrilla", g.subtitle.trim()].filter(Boolean).join(" · ").slice(0, 80)
}

function BarraGuardado({ valor, idProcedencia, alCambiar }: Propiedades) {
  const clienteConsulta = useQueryClient()
  const guardado = useParrillasGuardadas()
  const actual = idProcedencia ? guardado.data?.find((s) => s.id === idProcedencia) : undefined

  const [nombreEscrito, establecerNombreEscrito] = useState<string | null>(null)
  const [mensaje, establecerMensaje] = useState<string | null>(null)
  const nombre = nombreEscrito ?? actual?.name ?? nombrePredeterminado(valor)

  function refrescar() {
    void clienteConsulta.invalidateQueries({ queryKey: ["saved-grids"] })
  }

  const crear = useMutation({
    mutationFn: () => crearParrillaGuardada(nombre, valor),
    onSuccess: (id) => {
      alCambiar(valor, id)
      establecerNombreEscrito(null)
      establecerMensaje("Guardada como parrilla nueva.")
      refrescar()
    },
  })

  const actualizar = useMutation({
    mutationFn: () => {
      if (!idProcedencia) throw new Error("No hay ninguna parrilla guardada que actualizar.")
      return actualizarParrillaGuardada(idProcedencia, nombre, valor)
    },
    onSuccess: () => {
      establecerNombreEscrito(null)
      establecerMensaje("Parrilla guardada actualizada.")
      refrescar()
    },
  })

  const ocupado = crear.isPending || actualizar.isPending
  const error = crear.error ?? actualizar.error

  return (
    <fieldset className="space-y-3 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">
        Guardar la <span className="text-azul">parrilla</span>
      </legend>

      <div>
        <label htmlFor="grid-save-name" className="mb-1 block text-sm font-bold">
          Nombre con el que se guarda
        </label>
        <input
          id="grid-save-name"
          value={nombre}
          maxLength={80}
          onChange={(e) => establecerNombreEscrito(e.target.value)}
          className={claseEntrada}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={ocupado || nombre.trim() === ""}
          onClick={() => {
            establecerMensaje(null)
            crear.mutate()
          }}
          className={claseBotonPrincipal}
        >
          {crear.isPending ? "Guardando…" : "Guardar como nueva"}
        </button>
        {actual && (
          <button
            type="button"
            disabled={ocupado || nombre.trim() === ""}
            onClick={() => {
              establecerMensaje(null)
              actualizar.mutate()
            }}
            className={claseBoton}
          >
            {actualizar.isPending ? "Guardando…" : `Actualizar «${actual.name}»`}
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Esto solo guarda la parrilla en tu lista. <strong>No cambia ningún artículo</strong>, ni
        publicado ni en borrador: cada artículo tiene su propia copia. Para cambiar la de un artículo,
        edita su bloque y guarda el artículo.
      </p>

      {mensaje && (
        <p role="status" className="text-sm">
          {mensaje}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {mensajeErrorParrilla(error)}
        </p>
      )}
    </fieldset>
  )
}

export default function EditorParrilla({ valor, idProcedencia, alCambiar }: Propiedades) {
  const uid = useId()
  const clienteConsulta = useQueryClient()
  const refGrafico = useRef<HTMLDivElement>(null)
  const plantilla = usePilotos()
  const [hd, establecerHd] = useState(false)
  const [exportando, establecerExportando] = useState(false)
  const [errorExportacion, establecerErrorExportacion] = useState<string | null>(null)
  const [mensajePlantilla, establecerMensajePlantilla] = useState<string | null>(null)

  const pilotos = plantilla.data ?? []
  const ordenado = ordenarPilotos(pilotos)
  const equipos = Array.from(new Set(pilotos.map((d) => d.team).filter(Boolean)))

  function establecer(cambios: Partial<DatosParrilla>) {
    alCambiar({ ...valor, ...cambios }, idProcedencia)
  }
  function establecerPiloto(indice: number, cambios: Partial<PilotoParrilla>) {
    establecer({ drivers: valor.drivers.map((d, i) => (i === indice ? { ...d, ...cambios } : d)) })
  }

  function mover(indice: number, dir: -1 | 1) {
    const to = indice + dir
    if (to < 0 || to >= valor.drivers.length) return
    const siguiente = [...valor.drivers]
    ;[siguiente[indice], siguiente[to]] = [siguiente[to], siguiente[indice]]
    establecer({ drivers: siguiente })
  }

  function establecerConteo(conteo: number) {
    const lienzoActual = valor.drivers
    establecer({
      drivers:
        conteo > lienzoActual.length
          ? [...lienzoActual, ...Array.from({ length: conteo - lienzoActual.length }, pilotoVacio)]
          : lienzoActual.slice(0, conteo),
    })
  }

  function desdePlantilla(r: PilotoPlantilla, tiempo: string): PilotoParrilla {
    return { name: r.name, number: r.number, team: r.team, color: r.color, photo: r.photo, time: tiempo }
  }

  // Rellena los puestos con la plantilla, por número de coche. Después se reordena.
  function rellenarDesdePlantilla() {
    if (valor.drivers.some((d) => d.name.trim() !== "")) {
      if (!window.confirm("Se sustituirán los pilotos que ya hay puestos. ¿Continuar?")) return
    }
    const porNumero = [...pilotos].sort(
      (a, b) =>
        (Number(a.number) || 999) - (Number(b.number) || 999) || a.name.localeCompare(b.name, "es")
    )
    establecer({
      drivers: valor.drivers.map((_, i) => (porNumero[i] ? desdePlantilla(porNumero[i], "") : pilotoVacio())),
    })
  }

  // Foto nueva de un piloto; si viene de la búsqueda, se rellenan también su nombre y número
  function establecerFoto(indice: number, url: string, coincidencia?: CoincidenciaJugador) {
    const restablecer = { zoom: undefined, fx: undefined, fy: undefined }
    const siguiente = valor.drivers.map((d, i) => {
      if (i !== indice) return d
      if (!coincidencia) return { ...d, ...restablecer, photo: url }
      return {
        ...d,
        ...restablecer,
        photo: url,
        name: d.name || coincidencia.name,
        number: d.number || coincidencia.number.replace(/\D/g, "").slice(0, 2),
      }
    })
    const credito =
      coincidencia && !valor.credit.includes("TheSportsDB")
        ? [valor.credit, "Fotos: TheSportsDB"].filter(Boolean).join(" · ")
        : valor.credit
    establecer({ drivers: siguiente, credit: credito })
  }

  function cambiarEquipo(indice: number, equipo: string) {
    const conocido = pilotos.find((r) => r.team.toLowerCase() === equipo.trim().toLowerCase())
    establecerPiloto(indice, { team: equipo, ...(conocido ? { color: conocido.color } : {}) })
  }

  const guardarEnPlantilla = useMutation({
    mutationFn: (d: PilotoParrilla) =>
      guardarPiloto({ name: d.name, number: d.number, team: d.team, color: d.color, photo: d.photo }, null),
    onSuccess: (_datos, d) => {
      establecerMensajePlantilla(`${d.name} guardado en la plantilla.`)
      void clienteConsulta.invalidateQueries({ queryKey: ["f1-drivers"] })
    },
  })

  async function descargar() {
    const nodo = refGrafico.current
    if (!nodo) return
    establecerExportando(true)
    establecerErrorExportacion(null)
    try {
      await descargarNodoComoPng(
        nodo,
        PARRILLA_W,
        altoParrilla(valor.format),
        `parrilla-${nombreSeguroArchivo(valor.title)}.png`,
        hd
      )
    } catch {
      establecerErrorExportacion(
        "No se ha podido generar la imagen. Comprueba que todas las fotos se ven bien en la vista previa y vuelve a intentarlo."
      )
    } finally {
      establecerExportando(false)
    }
  }

  const conteos = Array.from({ length: MAXIMO_PARRILLA - MINIMO_PARRILLA + 1 }, (_, i) => MINIMO_PARRILLA + i)

  return (
    <div className="space-y-5">
      <PanelPlantillaParrilla />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-title`} className="mb-1 block text-sm font-bold">
            Título
          </label>
          <input
            id={`${uid}-title`}
            value={valor.title}
            maxLength={60}
            onChange={(e) => establecer({ title: e.target.value })}
            className={claseEntrada}
          />
        </div>
        <div>
          <label htmlFor={`${uid}-subtitle`} className="mb-1 block text-sm font-bold">
            Subtítulo (gran premio, circuito…)
          </label>
          <input
            id={`${uid}-subtitle`}
            value={valor.subtitle}
            maxLength={80}
            placeholder="GP de España · Circuit de Barcelona-Catalunya"
            onChange={(e) => establecer({ subtitle: e.target.value })}
            className={claseEntrada}
          />
        </div>
        <div>
          <label htmlFor={`${uid}-count`} className="mb-1 block text-sm font-bold">
            Coches en la parrilla
          </label>
          <select
            id={`${uid}-count`}
            value={valor.drivers.length}
            onChange={(e) => establecerConteo(Number(e.target.value))}
            className={claseEntrada}
          >
            {conteos.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-format`} className="mb-1 block text-sm font-bold">
            Formato de la imagen
          </label>
          <select
            id={`${uid}-format`}
            value={valor.format}
            onChange={(e) => establecer({ format: e.target.value === "square" ? "square" : "portrait" })}
            className={claseEntrada}
          >
            <option value="portrait">Vertical (1080 × 1350)</option>
            <option value="square">Cuadrado (1080 × 1080, más apretado)</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-theme`} className="mb-1 block text-sm font-bold">
            Estilo de la imagen descargada
          </label>
          <select
            id={`${uid}-theme`}
            value={valor.theme}
            onChange={(e) => establecer({ theme: e.target.value === "light" ? "light" : "dark" })}
            className={claseEntrada}
          >
            <option value="dark">Oscuro (fondo negro)</option>
            <option value="light">Claro (fondo blanco)</option>
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            Dentro del artículo, la parrilla sigue el modo claro u oscuro de la web.
          </p>
        </div>
        <div>
          <label htmlFor={`${uid}-credit`} className="mb-1 block text-sm font-bold">
            Crédito de las fotos (sale abajo a la derecha)
          </label>
          <input
            id={`${uid}-credit`}
            value={valor.credit}
            maxLength={80}
            placeholder="Fotos: …"
            onChange={(e) => establecer({ credit: e.target.value })}
            className={claseEntrada}
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold italic uppercase">
            Orden de <span className="text-azul">salida</span>
          </h3>
          {pilotos.length > 0 && (
            <button type="button" onClick={rellenarDesdePlantilla} className={claseBoton}>
              Rellenar con la plantilla
            </button>
          )}
        </div>
        <p className="mb-2 text-xs text-muted-foreground">
          P1 es la pole. Elige a cada piloto de la plantilla y colócalo con las flechas. El tiempo o la
          diferencia es opcional (por ejemplo, 1:12.345 o +0.123).
        </p>

        <datalist id={`${uid}-teams`}>
          {equipos.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>

        <ul className="space-y-2">
          {valor.drivers.map((d, i) => (
            <li key={i} className="space-y-2 border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-14 shrink-0 font-display text-2xl font-bold italic leading-none">
                  P{i + 1}
                </span>

                {ordenado.length > 0 && (
                  <select
                    aria-label={`Elegir de la plantilla al piloto del puesto ${i + 1}`}
                    value=""
                    onChange={(e) => {
                      const elegido = pilotos.find((r) => r.id === e.target.value)
                      if (elegido) {
                        establecerMensajePlantilla(null)
                        establecerPiloto(i, {
                          ...desdePlantilla(elegido, d.time),
                          zoom: undefined,
                          fx: undefined,
                          fy: undefined,
                        })
                      }
                    }}
                    className={`${claseEntrada} w-auto min-w-48`}
                  >
                    <option value="">Elegir piloto…</option>
                    {ordenado.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.number ? `${r.number} · ` : ""}
                        {r.name}
                        {r.team ? ` (${r.team})` : ""}
                      </option>
                    ))}
                  </select>
                )}

                <span className="flex min-w-32 flex-1 items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className="inline-block size-3 shrink-0 -skew-x-12"
                    style={{ background: d.color }}
                  />
                  <span className="truncate">
                    {d.name || "Sin piloto"}
                    {d.team ? ` · ${d.team}` : ""}
                  </span>
                </span>

                <input
                  aria-label={`Tiempo o diferencia del puesto ${i + 1}`}
                  value={d.time}
                  maxLength={14}
                  placeholder="1:12.345"
                  onChange={(e) => establecerPiloto(i, { time: e.target.value })}
                  className={`${claseEntrada} w-28`}
                />
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => mover(i, -1)}
                  aria-label={`Subir al piloto del puesto ${i + 1}`}
                  className={claseBoton}
                >
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={i === valor.drivers.length - 1}
                  onClick={() => mover(i, 1)}
                  aria-label={`Bajar al piloto del puesto ${i + 1}`}
                  className={claseBoton}
                >
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
              </div>

              <details className="border-t border-border pt-2">
                <summary className="cursor-pointer text-xs font-bold">Datos y foto del piloto</summary>

                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      aria-label={`Número del piloto del puesto ${i + 1}`}
                      inputMode="numeric"
                      maxLength={2}
                      value={d.number}
                      placeholder="Nº"
                      onChange={(e) => establecerPiloto(i, { number: e.target.value.replace(/\D/g, "").slice(0, 2) })}
                      className={`${claseEntrada} w-16`}
                    />
                    <input
                      aria-label={`Nombre del piloto del puesto ${i + 1}`}
                      value={d.name}
                      maxLength={40}
                      placeholder="Nombre (por ejemplo, Max Verstappen)"
                      onChange={(e) => establecerPiloto(i, { name: e.target.value })}
                      className={`${claseEntrada} min-w-48 flex-1`}
                    />
                    <input
                      aria-label={`Equipo del piloto del puesto ${i + 1}`}
                      list={`${uid}-teams`}
                      value={d.team}
                      maxLength={40}
                      placeholder="Equipo"
                      onChange={(e) => cambiarEquipo(i, e.target.value)}
                      className={`${claseEntrada} min-w-40 flex-1`}
                    />
                    <input
                      aria-label={`Color del equipo del puesto ${i + 1}`}
                      type="color"
                      value={d.color}
                      onChange={(e) => establecerPiloto(i, { color: e.target.value })}
                      className="h-10 w-14 cursor-pointer border border-field-border bg-field p-1"
                    />
                  </div>

                  <CampoFoto
                    etiqueta={`Foto del piloto del puesto ${i + 1}`}
                    valor={d.photo}
                    nombreBusqueda={d.name}
                    alCambiar={(url, coincidencia) => establecerFoto(i, url, coincidencia)}
                  />

                  {d.photo && (
                    <EncuadreCara
                      jugador={d}
                      etiqueta={`del piloto del puesto ${i + 1}`}
                      alCambiar={(cambios) => establecerPiloto(i, cambios)}
                    />
                  )}

                  <button
                    type="button"
                    disabled={guardarEnPlantilla.isPending || d.name.trim() === ""}
                    onClick={() => {
                      establecerMensajePlantilla(null)
                      guardarEnPlantilla.mutate(d)
                    }}
                    className={claseBoton}
                  >
                    Guardar en la plantilla
                  </button>
                </div>
              </details>
            </li>
          ))}
        </ul>

        {mensajePlantilla && (
          <p role="status" className="mt-2 text-sm">
            {mensajePlantilla}
          </p>
        )}
        {guardarEnPlantilla.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {mensajeErrorParrilla(guardarEnPlantilla.error)}
          </p>
        )}
      </div>

      <div>
        <h3 className="font-display text-xl font-bold italic uppercase">
          Vista <span className="text-azul">previa</span>
        </h3>
        <div className="mt-2 max-w-3xl border border-border">
          <ParrillaEscalada parrilla={valor} refGrafico={refGrafico} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={exportando}
            onClick={() => void descargar()}
            className={`${claseBotonPrincipal} inline-flex items-center gap-2`}
          >
            <Download size={18} aria-hidden="true" />
            {exportando ? "Generando…" : "Descargar imagen (PNG)"}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={hd}
              onChange={(e) => establecerHd(e.target.checked)}
              className="size-4 accent-azul"
            />
            Alta resolución (2160 px, pesa más)
          </label>
        </div>
        {errorExportacion && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {errorExportacion}
          </p>
        )}
      </div>

      <BarraGuardado valor={valor} idProcedencia={idProcedencia} alCambiar={alCambiar} />
    </div>
  )
}