import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import AlineacionEscalada from "@/componentes/alineacion/AlineacionEscalada";
import {
  LIENZO_W,
  FORMACIONES,
  altoLienzo,
  esFormacion,
  disposicionPuestos,
  type DatosAlineacion,
  type JugadorAlineacion,
} from "@/biblioteca/alineacion";
import type { CoincidenciaJugador } from "@/biblioteca/api-alineacion";
import { usePlantilla, useAlineacionesGuardadas } from "@/biblioteca/consultas-alineacion";
import { descargarNodoComoPng, nombreSeguroArchivo } from "@/biblioteca/exportar-alineacion";
import {
  crearAlineacionGuardada,
  guardarJugadorPlantilla,
  mensajeErrorAlmacen,
  actualizarAlineacionGuardada,
} from "@/biblioteca/almacen-alineacion";
import PanelEquipoAlineacion from "./PanelEquipoAlineacion";
import CampoFoto from "./CampoFoto";
import EncuadreCara from "./EncuadreCara";
import { claseBoton, claseEntrada, claseBotonPrincipal } from "./estilos";
import MejorarFotosAlineacion from "./MejorarFotosAlineacion"

interface Propiedades {
  valor: DatosAlineacion;
  idProcedencia: string | null; // alineación guardada de la que viene (para «Actualizar»)
  // Un solo aviso con los dos datos: así uno no pisa al otro
  alCambiar: (valor: DatosAlineacion, idProcedencia: string | null) => void;
}

function nombrePredeterminado(l: DatosAlineacion): string {
  return [l.team.trim() || "Alineación", l.title.trim()]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 80);
}

function BarraGuardado({ valor, idProcedencia, alCambiar }: Propiedades) {
  const clienteConsulta = useQueryClient();
  const guardado = useAlineacionesGuardadas();
  const actual = idProcedencia
    ? guardado.data?.find((s) => s.id === idProcedencia)
    : undefined;

  const [nombreEscrito, establecerNombreEscrito] = useState<string | null>(null);
  const [mensaje, establecerMensaje] = useState<string | null>(null);
  const nombre = nombreEscrito ?? actual?.name ?? nombrePredeterminado(valor);

  function refrescar() {
    void clienteConsulta.invalidateQueries({ queryKey: ["saved-lineups"] });
  }

  const crear = useMutation({
    mutationFn: () => crearAlineacionGuardada(nombre, valor),
    onSuccess: (id) => {
      alCambiar(valor, id);
      establecerNombreEscrito(null);
      establecerMensaje("Guardada como alineación nueva.");
      refrescar();
    },
  });

  const actualizar = useMutation({
    mutationFn: () => {
      if (!idProcedencia)
        throw new Error("No hay ninguna alineación guardada que actualizar.");
      return actualizarAlineacionGuardada(idProcedencia, nombre, valor);
    },
    onSuccess: () => {
      establecerNombreEscrito(null);
      establecerMensaje("Alineación guardada actualizada.");
      refrescar();
    },
  });

  const ocupado = crear.isPending || actualizar.isPending;
  const error = crear.error ?? actualizar.error;

  return (
    <fieldset className="space-y-3 border border-border p-4">
      <legend className="px-2 font-display text-xl font-bold italic uppercase">
        Guardar la <span className="text-azul">alineación</span>
      </legend>

      <div>
        <label
          htmlFor="lineup-save-name"
          className="mb-1 block text-sm font-bold"
        >
          Nombre con el que se guarda
        </label>
        <input
          id="lineup-save-name"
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
            establecerMensaje(null);
            crear.mutate();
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
              establecerMensaje(null);
              actualizar.mutate();
            }}
            className={claseBoton}
          >
            {actualizar.isPending ? "Guardando…" : `Actualizar «${actual.name}»`}
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Esto solo guarda la alineación en tu lista.{" "}
        <strong>No cambia ningún artículo</strong>, ni publicado ni en borrador:
        cada artículo tiene su propia copia. Para cambiar la de un artículo,
        edita su bloque y guarda el artículo.
      </p>

      {mensaje && (
        <p role="status" className="text-sm">
          {mensaje}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {mensajeErrorAlmacen(error)}
        </p>
      )}
    </fieldset>
  );
}

export default function EditorAlineacion({ valor, idProcedencia, alCambiar }: Propiedades) {
  const clienteConsulta = useQueryClient();
  const refGrafico = useRef<HTMLDivElement>(null);
  const [hd, establecerHd] = useState(false);
  const [exportando, establecerExportando] = useState(false);
  const [errorExportacion, establecerErrorExportacion] = useState<string | null>(null);
  const [mensajePlantilla, establecerMensajePlantilla] = useState<string | null>(null);

  const plantilla = usePlantilla(valor.teamId);
  const puestos = disposicionPuestos(valor.formation);

  function establecer(cambios: Partial<DatosAlineacion>) {
    alCambiar({ ...valor, ...cambios }, idProcedencia);
  }
  function establecerJugador(indice: number, cambios: Partial<JugadorAlineacion>) {
    establecer({
      players: valor.players.map((p, i) =>
        i === indice ? { ...p, ...cambios } : p,
      ),
    });
  }

  // Foto nueva de un jugador; si viene de la búsqueda, se rellenan también su nombre y dorsal
  function establecerFoto(indice: number, url: string, coincidencia?: CoincidenciaJugador) {
    const restablecer = { zoom: undefined, fx: undefined, fy: undefined };
    const jugadores = valor.players.map((p, i) => {
      if (i !== indice) return p;
      if (!coincidencia) return { ...p, photo: url, ...restablecer };
      return {
        ...p,
        ...restablecer,
        photo: url,
        name: p.name || coincidencia.name,
        number: p.number || coincidencia.number.replace(/\D/g, "").slice(0, 2),
      };
    });
    const credito =
      coincidencia && !valor.credit.includes("TheSportsDB")
        ? [valor.credit, "Fotos: TheSportsDB"].filter(Boolean).join(" · ")
        : valor.credit;
    establecer({ players: jugadores, credit: credito });
  }

  const guardarEnPlantilla = useMutation({
    mutationFn: (p: JugadorAlineacion) => guardarJugadorPlantilla(valor.teamId, p),
    onSuccess: (_datos, p) => {
      establecerMensajePlantilla(`${p.name} guardado en la plantilla.`);
      void clienteConsulta.invalidateQueries({
        queryKey: ["lineup-roster", valor.teamId],
      });
    },
  });

  async function descargar() {
    const nodo = refGrafico.current;
    if (!nodo) return;
    establecerExportando(true);
    establecerErrorExportacion(null);
    try {
      await descargarNodoComoPng(
        nodo,
        LIENZO_W,
        altoLienzo(valor.format),
        `alineacion-${nombreSeguroArchivo(valor.team)}.png`,
        hd,
      );
    } catch {
      establecerErrorExportacion(
        "No se ha podido generar la imagen. Comprueba que todas las fotos se ven bien en la vista previa y vuelve a intentarlo.",
      );
    } finally {
      establecerExportando(false);
    }
  }

  return (
    <div className="space-y-5">
      <PanelEquipoAlineacion valor={valor} alAplicar={establecer} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="lineup-title"
            className="mb-1 block text-sm font-bold"
          >
            Título
          </label>
          <input
            id="lineup-title"
            value={valor.title}
            maxLength={60}
            onChange={(e) => establecer({ title: e.target.value })}
            className={claseEntrada}
          />
        </div>
        <div>
          <label
            htmlFor="lineup-subtitle"
            className="mb-1 block text-sm font-bold"
          >
            Subtítulo (partido, jornada…)
          </label>
          <input
            id="lineup-subtitle"
            value={valor.subtitle}
            maxLength={80}
            placeholder="LaLiga · Jornada 10 · vs Real Madrid"
            onChange={(e) => establecer({ subtitle: e.target.value })}
            className={claseEntrada}
          />
        </div>
        <div>
          <label htmlFor="lineup-team" className="mb-1 block text-sm font-bold">
            Equipo
          </label>
          <input
            id="lineup-team"
            value={valor.team}
            maxLength={40}
            onChange={(e) => establecer({ team: e.target.value })}
            className={claseEntrada}
          />
        </div>
        <div>
          <label
            htmlFor="lineup-coach"
            className="mb-1 block text-sm font-bold"
          >
            Entrenador (opcional)
          </label>
          <input
            id="lineup-coach"
            value={valor.coach}
            maxLength={40}
            onChange={(e) => establecer({ coach: e.target.value })}
            className={claseEntrada}
          />
        </div>
        <div>
          <p className="mb-1 text-sm font-bold">Escudo del equipo</p>
          <CampoFoto
            etiqueta="Escudo del equipo"
            forma="square"
            valor={valor.crest}
            alCambiar={(url) => establecer({ crest: url })}
          />
        </div>
        <div>
          <p className="mb-1 text-sm font-bold">Foto del entrenador</p>
          <CampoFoto
            etiqueta="Foto del entrenador"
            valor={valor.coachPhoto}
            alCambiar={(url) => establecer({ coachPhoto: url })}
          />
        </div>
        <div>
          <label
            htmlFor="lineup-formation"
            className="mb-1 block text-sm font-bold"
          >
            Formación
          </label>
          <select
            id="lineup-formation"
            value={valor.formation}
            onChange={(e) => {
              if (esFormacion(e.target.value))
                establecer({ formation: e.target.value });
            }}
            className={claseEntrada}
          >
            {FORMACIONES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="lineup-format"
            className="mb-1 block text-sm font-bold"
          >
            Formato de la imagen
          </label>
          <select
            id="lineup-format"
            value={valor.format}
            onChange={(e) =>
              establecer({
                format: e.target.value === "square" ? "square" : "portrait",
              })
            }
            className={claseEntrada}
          >
            <option value="portrait">Vertical (1080 × 1350)</option>
            <option value="square">Cuadrado (1080 × 1080)</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="lineup-theme"
            className="mb-1 block text-sm font-bold"
          >
            Estilo de la imagen descargada
          </label>
          <select
            id="lineup-theme"
            value={valor.theme}
            onChange={(e) =>
              establecer({ theme: e.target.value === "light" ? "light" : "dark" })
            }
            className={claseEntrada}
          >
            <option value="dark">Oscuro (fondo negro)</option>
            <option value="light">Claro (fondo blanco)</option>
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            Dentro del artículo, la alineación sigue el modo claro u oscuro de
            la web.
          </p>
        </div>
        <div>
          <label
            htmlFor="lineup-color"
            className="mb-1 block text-sm font-bold"
          >
            Color del equipo
          </label>
          <input
            id="lineup-color"
            type="color"
            value={valor.primary}
            onChange={(e) => establecer({ primary: e.target.value })}
            className="h-10 w-20 cursor-pointer border border-field-border bg-field p-1"
          />
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="lineup-credit"
            className="mb-1 block text-sm font-bold"
          >
            Crédito de las fotos (sale abajo a la derecha)
          </label>
          <input
            id="lineup-credit"
            value={valor.credit}
            maxLength={80}
            placeholder="Fotos: …"
            onChange={(e) => establecer({ credit: e.target.value })}
            className={claseEntrada}
          />
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl font-bold italic uppercase">
          Los 11 <span className="text-azul">titulares</span>
        </h3>
        <p className="mb-2 text-xs text-muted-foreground">
          Van en el orden del campo: portero, defensas, centrocampistas y
          delanteros, de izquierda a derecha.
          {valor.teamId
            ? " Puedes elegir a cada jugador de la plantilla del equipo."
            : " Elige un equipo guardado para poder elegir a los jugadores de su plantilla."}
        </p>

        <ul className="space-y-2">
          {valor.players.map((p, i) => (
            <li key={i} className="space-y-2 border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-28 shrink-0 text-xs font-bold uppercase text-muted-foreground">
                  {puestos[i]?.role ?? "Jugador"}
                </span>
                <input
                  aria-label={`Dorsal del jugador ${i + 1}`}
                  inputMode="numeric"
                  maxLength={2}
                  value={p.number}
                  placeholder="Nº"
                  onChange={(e) =>
                    establecerJugador(i, {
                      number: e.target.value.replace(/\D/g, "").slice(0, 2),
                    })
                  }
                  className={`${claseEntrada} w-16`}
                />
                <input
                  aria-label={`Nombre del jugador ${i + 1}`}
                  value={p.name}
                  maxLength={40}
                  placeholder="Nombre"
                  onChange={(e) => establecerJugador(i, { name: e.target.value })}
                  className={`${claseEntrada} min-w-40 flex-1`}
                />
              </div>

              {valor.teamId && (
                <div className="flex flex-wrap items-center gap-2">
                  {plantilla.data && plantilla.data.length > 0 && (
                    <select
                      aria-label={`Elegir de la plantilla al jugador ${i + 1}`}
                      value=""
                      onChange={(e) => {
                        const elegido = plantilla.data?.find(
                          (r) => r.id === e.target.value,
                        );
                        if (elegido) {
                          establecerMensajePlantilla(null);
                          establecerJugador(i, {
                            name: elegido.name,
                            number: elegido.number,
                            photo: elegido.photo,
                            zoom: undefined,
                            fx: undefined,
                            fy: undefined,
                          });
                        }
                      }}
                      className={`${claseEntrada} w-auto min-w-52`}
                    >
                      <option value="">Elegir de la plantilla…</option>
                      {plantilla.data.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.number ? `${r.number} · ` : ""}
                          {r.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={guardarEnPlantilla.isPending || p.name.trim() === ""}
                    onClick={() => {
                      establecerMensajePlantilla(null);
                      guardarEnPlantilla.mutate(p);
                    }}
                    aria-label={`Guardar al jugador ${i + 1} en la plantilla`}
                    className={claseBoton}
                  >
                    Guardar en la plantilla
                  </button>
                </div>
              )}

              <CampoFoto
                etiqueta={`Foto del jugador ${i + 1}`}
                valor={p.photo}
                nombreBusqueda={p.name}
                alCambiar={(url, coincidencia) => establecerFoto(i, url, coincidencia)}
              />
              {p.photo && (
                <EncuadreCara
                  jugador={p}
                  etiqueta={`del jugador ${i + 1}`}
                  alCambiar={(cambios) => establecerJugador(i, cambios)}
                />
              )}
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
            {mensajeErrorAlmacen(guardarEnPlantilla.error)}
          </p>
        )}
      </div>

      <MejorarFotosAlineacion valor={valor} alAplicar={establecer} />
      <div>
        <h3 className="font-display text-xl font-bold italic uppercase">
          Vista <span className="text-azul">previa</span>
        </h3>
        <div className="mt-2 max-w-lg border border-border">
          {" "}
          <AlineacionEscalada alineacion={valor} refGrafico={refGrafico} />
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
  );
}
