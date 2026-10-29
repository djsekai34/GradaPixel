import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import ScaledLineup from "@/components/lineup/ScaledLineup";
import {
  CANVAS_W,
  FORMATIONS,
  canvasHeight,
  isFormation,
  slotLayout,
  type LineupData,
  type LineupPlayer,
} from "@/lib/lineup";
import type { PlayerHit } from "@/lib/lineup-api";
import { useRoster, useSavedLineups } from "@/lib/lineup-queries";
import { downloadNodeAsPng, fileSafeName } from "@/lib/lineup-export";
import {
  createSavedLineup,
  saveRosterPlayer,
  storeErrorMessage,
  updateSavedLineup,
} from "@/lib/lineup-store";
import LineupTeamPanel from "./LineupTeamPanel";
import PhotoField from "./PhotoField";
import FaceFraming from "./FaceFraming";
import { buttonClass, inputClass, primaryButtonClass } from "./ui";
import ImproveLineupPhotos from "./ImproveLineupPhotos"

interface Props {
  value: LineupData;
  sourceId: string | null; // alineación guardada de la que viene (para «Actualizar»)
  // Un solo aviso con los dos datos: así uno no pisa al otro
  onChange: (value: LineupData, sourceId: string | null) => void;
}

function defaultName(l: LineupData): string {
  return [l.team.trim() || "Alineación", l.title.trim()]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 80);
}

function SaveBar({ value, sourceId, onChange }: Props) {
  const queryClient = useQueryClient();
  const saved = useSavedLineups();
  const current = sourceId
    ? saved.data?.find((s) => s.id === sourceId)
    : undefined;

  const [typedName, setTypedName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const name = typedName ?? current?.name ?? defaultName(value);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["saved-lineups"] });
  }

  const create = useMutation({
    mutationFn: () => createSavedLineup(name, value),
    onSuccess: (id) => {
      onChange(value, id);
      setTypedName(null);
      setMessage("Guardada como alineación nueva.");
      refresh();
    },
  });

  const update = useMutation({
    mutationFn: () => {
      if (!sourceId)
        throw new Error("No hay ninguna alineación guardada que actualizar.");
      return updateSavedLineup(sourceId, name, value);
    },
    onSuccess: () => {
      setTypedName(null);
      setMessage("Alineación guardada actualizada.");
      refresh();
    },
  });

  const busy = create.isPending || update.isPending;
  const error = create.error ?? update.error;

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
          value={name}
          maxLength={80}
          onChange={(e) => setTypedName(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || name.trim() === ""}
          onClick={() => {
            setMessage(null);
            create.mutate();
          }}
          className={primaryButtonClass}
        >
          {create.isPending ? "Guardando…" : "Guardar como nueva"}
        </button>
        {current && (
          <button
            type="button"
            disabled={busy || name.trim() === ""}
            onClick={() => {
              setMessage(null);
              update.mutate();
            }}
            className={buttonClass}
          >
            {update.isPending ? "Guardando…" : `Actualizar «${current.name}»`}
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Esto solo guarda la alineación en tu lista.{" "}
        <strong>No cambia ningún artículo</strong>, ni publicado ni en borrador:
        cada artículo tiene su propia copia. Para cambiar la de un artículo,
        edita su bloque y guarda el artículo.
      </p>

      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {storeErrorMessage(error)}
        </p>
      )}
    </fieldset>
  );
}

export default function LineupEditor({ value, sourceId, onChange }: Props) {
  const queryClient = useQueryClient();
  const graphicRef = useRef<HTMLDivElement>(null);
  const [hd, setHd] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [rosterMessage, setRosterMessage] = useState<string | null>(null);

  const roster = useRoster(value.teamId);
  const slots = slotLayout(value.formation);

  function set(patch: Partial<LineupData>) {
    onChange({ ...value, ...patch }, sourceId);
  }
  function setPlayer(index: number, patch: Partial<LineupPlayer>) {
    set({
      players: value.players.map((p, i) =>
        i === index ? { ...p, ...patch } : p,
      ),
    });
  }

  // Foto nueva de un jugador; si viene de la búsqueda, se rellenan también su nombre y dorsal
  function setPhoto(index: number, url: string, hit?: PlayerHit) {
    const reset = { zoom: undefined, fx: undefined, fy: undefined };
    const players = value.players.map((p, i) => {
      if (i !== index) return p;
      if (!hit) return { ...p, photo: url, ...reset };
      return {
        ...p,
        ...reset,
        photo: url,
        name: p.name || hit.name,
        number: p.number || hit.number.replace(/\D/g, "").slice(0, 2),
      };
    });
    const credit =
      hit && !value.credit.includes("TheSportsDB")
        ? [value.credit, "Fotos: TheSportsDB"].filter(Boolean).join(" · ")
        : value.credit;
    set({ players, credit });
  }

  const saveToRoster = useMutation({
    mutationFn: (p: LineupPlayer) => saveRosterPlayer(value.teamId, p),
    onSuccess: (_data, p) => {
      setRosterMessage(`${p.name} guardado en la plantilla.`);
      void queryClient.invalidateQueries({
        queryKey: ["lineup-roster", value.teamId],
      });
    },
  });

  async function download() {
    const node = graphicRef.current;
    if (!node) return;
    setExporting(true);
    setExportError(null);
    try {
      await downloadNodeAsPng(
        node,
        CANVAS_W,
        canvasHeight(value.format),
        `alineacion-${fileSafeName(value.team)}.png`,
        hd,
      );
    } catch {
      setExportError(
        "No se ha podido generar la imagen. Comprueba que todas las fotos se ven bien en la vista previa y vuelve a intentarlo.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <LineupTeamPanel value={value} onApply={set} />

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
            value={value.title}
            maxLength={60}
            onChange={(e) => set({ title: e.target.value })}
            className={inputClass}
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
            value={value.subtitle}
            maxLength={80}
            placeholder="LaLiga · Jornada 10 · vs Real Madrid"
            onChange={(e) => set({ subtitle: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lineup-team" className="mb-1 block text-sm font-bold">
            Equipo
          </label>
          <input
            id="lineup-team"
            value={value.team}
            maxLength={40}
            onChange={(e) => set({ team: e.target.value })}
            className={inputClass}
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
            value={value.coach}
            maxLength={40}
            onChange={(e) => set({ coach: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <p className="mb-1 text-sm font-bold">Escudo del equipo</p>
          <PhotoField
            label="Escudo del equipo"
            shape="square"
            value={value.crest}
            onChange={(url) => set({ crest: url })}
          />
        </div>
        <div>
          <p className="mb-1 text-sm font-bold">Foto del entrenador</p>
          <PhotoField
            label="Foto del entrenador"
            value={value.coachPhoto}
            onChange={(url) => set({ coachPhoto: url })}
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
            value={value.formation}
            onChange={(e) => {
              if (isFormation(e.target.value))
                set({ formation: e.target.value });
            }}
            className={inputClass}
          >
            {FORMATIONS.map((f) => (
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
            value={value.format}
            onChange={(e) =>
              set({
                format: e.target.value === "square" ? "square" : "portrait",
              })
            }
            className={inputClass}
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
            value={value.theme}
            onChange={(e) =>
              set({ theme: e.target.value === "light" ? "light" : "dark" })
            }
            className={inputClass}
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
            value={value.primary}
            onChange={(e) => set({ primary: e.target.value })}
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
            value={value.credit}
            maxLength={80}
            placeholder="Fotos: …"
            onChange={(e) => set({ credit: e.target.value })}
            className={inputClass}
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
          {value.teamId
            ? " Puedes elegir a cada jugador de la plantilla del equipo."
            : " Elige un equipo guardado para poder elegir a los jugadores de su plantilla."}
        </p>

        <ul className="space-y-2">
          {value.players.map((p, i) => (
            <li key={i} className="space-y-2 border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-28 shrink-0 text-xs font-bold uppercase text-muted-foreground">
                  {slots[i]?.role ?? "Jugador"}
                </span>
                <input
                  aria-label={`Dorsal del jugador ${i + 1}`}
                  inputMode="numeric"
                  maxLength={2}
                  value={p.number}
                  placeholder="Nº"
                  onChange={(e) =>
                    setPlayer(i, {
                      number: e.target.value.replace(/\D/g, "").slice(0, 2),
                    })
                  }
                  className={`${inputClass} w-16`}
                />
                <input
                  aria-label={`Nombre del jugador ${i + 1}`}
                  value={p.name}
                  maxLength={40}
                  placeholder="Nombre"
                  onChange={(e) => setPlayer(i, { name: e.target.value })}
                  className={`${inputClass} min-w-40 flex-1`}
                />
              </div>

              {value.teamId && (
                <div className="flex flex-wrap items-center gap-2">
                  {roster.data && roster.data.length > 0 && (
                    <select
                      aria-label={`Elegir de la plantilla al jugador ${i + 1}`}
                      value=""
                      onChange={(e) => {
                        const chosen = roster.data?.find(
                          (r) => r.id === e.target.value,
                        );
                        if (chosen) {
                          setRosterMessage(null);
                          setPlayer(i, {
                            name: chosen.name,
                            number: chosen.number,
                            photo: chosen.photo,
                            zoom: undefined,
                            fx: undefined,
                            fy: undefined,
                          });
                        }
                      }}
                      className={`${inputClass} w-auto min-w-52`}
                    >
                      <option value="">Elegir de la plantilla…</option>
                      {roster.data.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.number ? `${r.number} · ` : ""}
                          {r.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={saveToRoster.isPending || p.name.trim() === ""}
                    onClick={() => {
                      setRosterMessage(null);
                      saveToRoster.mutate(p);
                    }}
                    aria-label={`Guardar al jugador ${i + 1} en la plantilla`}
                    className={buttonClass}
                  >
                    Guardar en la plantilla
                  </button>
                </div>
              )}

              <PhotoField
                label={`Foto del jugador ${i + 1}`}
                value={p.photo}
                searchName={p.name}
                onChange={(url, hit) => setPhoto(i, url, hit)}
              />
              {p.photo && (
                <FaceFraming
                  player={p}
                  label={`del jugador ${i + 1}`}
                  onChange={(patch) => setPlayer(i, patch)}
                />
              )}
            </li>
          ))}
        </ul>

        {rosterMessage && (
          <p role="status" className="mt-2 text-sm">
            {rosterMessage}
          </p>
        )}
        {saveToRoster.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {storeErrorMessage(saveToRoster.error)}
          </p>
        )}
      </div>

      <ImproveLineupPhotos value={value} onApply={set} />
      <div>
        <h3 className="font-display text-xl font-bold italic uppercase">
          Vista <span className="text-azul">previa</span>
        </h3>
        <div className="mt-2 max-w-lg border border-border">
          {" "}
          <ScaledLineup lineup={value} graphicRef={graphicRef} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void download()}
            className={`${primaryButtonClass} inline-flex items-center gap-2`}
          >
            <Download size={18} aria-hidden="true" />
            {exporting ? "Generando…" : "Descargar imagen (PNG)"}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={hd}
              onChange={(e) => setHd(e.target.checked)}
              className="size-4 accent-azul"
            />
            Alta resolución (2160 px, pesa más)
          </label>
        </div>
        {exportError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {exportError}
          </p>
        )}
      </div>

      <SaveBar value={value} sourceId={sourceId} onChange={onChange} />
    </div>
  );
}
