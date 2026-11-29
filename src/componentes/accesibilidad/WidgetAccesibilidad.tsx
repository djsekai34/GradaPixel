import { useEffect, useId, useRef, useState } from "react"
import { Accessibility, Minus, Plus, RotateCcw, X } from "lucide-react"
import { useT } from "@/componentes/idioma/useT"
import {
  AJUSTES_PREDETERMINADOS_A11Y,
  ESCALAS_TEXTO,
  aplicarA11y,
  esA11yPredeterminado,
  cargarA11y,
  guardarA11y,
  type AjustesA11y,
} from "@/biblioteca/accesibilidad"

function Interruptor({
  etiqueta,
  pista,
  marcado,
  alCambiar,
}: {
  etiqueta: string
  pista: string
  marcado: boolean
  alCambiar: (valor: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={marcado}
      onClick={() => alCambiar(!marcado)}
      className="flex w-full items-center justify-between gap-3 border border-border p-3 text-left transition-colors hover:border-azul"
    >
      <span>
        <span className="block text-sm font-bold">{etiqueta}</span>
        <span className="block text-xs text-muted-foreground">{pista}</span>
      </span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 border border-border transition-colors ${
          marcado ? "bg-azul" : "bg-muted"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 size-5 bg-white shadow transition-transform ${
            marcado ? "translate-x-5" : ""
          }`}
        />
      </span>
    </button>
  )
}

const botonPaso =
  "inline-flex size-10 items-center justify-center border border-border transition-colors hover:border-azul disabled:cursor-not-allowed disabled:opacity-40"

export default function WidgetAccesibilidad() {
  const t = useT()
  const [abierto, establecerAbierto] = useState(false)
  const [ajustes, establecerAjustes] = useState<AjustesA11y>(cargarA11y)
  const idPanel = useId()
  const idTitulo = useId()
  const refPanel = useRef<HTMLDivElement>(null)
  const refBoton = useRef<HTMLButtonElement>(null)

  // Aplicar y guardar cada cambio
  useEffect(() => {
    aplicarA11y(ajustes)
    guardarA11y(ajustes)
  }, [ajustes])

  // Al abrir, el foco pasa al panel (para quien navega con teclado o lector de pantalla)
  useEffect(() => {
    if (abierto) refPanel.current?.focus()
  }, [abierto])

  // Escape cierra el panel y devuelve el foco al botón; pulsar fuera también lo cierra
  useEffect(() => {
    if (!abierto) return

    function alTecla(e: KeyboardEvent) {
      if (e.key === "Escape") {
        establecerAbierto(false)
        refBoton.current?.focus()
      }
    }
    function alPuntero(e: PointerEvent) {
      const objetivo = e.target as Node
      if (!refPanel.current?.contains(objetivo) && !refBoton.current?.contains(objetivo)) {
        establecerAbierto(false)
      }
    }

    document.addEventListener("keydown", alTecla)
    document.addEventListener("pointerdown", alPuntero)
    return () => {
      document.removeEventListener("keydown", alTecla)
      document.removeEventListener("pointerdown", alPuntero)
    }
  }, [abierto])

  function actualizar<K extends keyof AjustesA11y>(key: K, valor: AjustesA11y[K]) {
    establecerAjustes((s) => ({ ...s, [key]: valor }))
  }

  const maximoEscala = ESCALAS_TEXTO.length - 1

  return (
    <div className="print:hidden">
      {abierto && (
        <div
          ref={refPanel}
          id={idPanel}
          role="dialog"
          aria-modal="false"
          aria-labelledby={idTitulo}
          tabIndex={-1}
          className="fixed bottom-20 right-4 z-40 max-h-[75vh] w-[min(92vw,22rem)] overflow-y-auto border-t-4 border-brand bg-background p-4 text-foreground shadow-2xl outline-none ring-1 ring-border"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id={idTitulo} className="font-display text-2xl font-bold italic uppercase leading-none">
              {t("a11y.titleA")}
              <span className="text-azul">{t("a11y.titleB")}</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                establecerAbierto(false)
                refBoton.current?.focus()
              }}
              aria-label={t("a11y.close")}
              className={botonPaso}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <div className="border border-border p-3">
              <p className="text-sm font-bold">{t("a11y.textSize")}</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  aria-label={t("a11y.smaller")}
                  disabled={ajustes.textScale === 0}
                  onClick={() => actualizar("textScale", Math.max(0, ajustes.textScale - 1))}
                  className={botonPaso}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <p aria-live="polite" className="min-w-20 text-center font-display text-2xl font-bold">
                  {ESCALAS_TEXTO[ajustes.textScale]}%
                </p>
                <button
                  type="button"
                  aria-label={t("a11y.larger")}
                  disabled={ajustes.textScale === maximoEscala}
                  onClick={() => actualizar("textScale", Math.min(maximoEscala, ajustes.textScale + 1))}
                  className={botonPaso}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <Interruptor
              etiqueta={t("a11y.contrast")}
              pista={t("a11y.contrastHint")}
              marcado={ajustes.contrast === "high"}
              alCambiar={(v) => actualizar("contrast", v ? "high" : "normal")}
            />
            <Interruptor
              etiqueta={t("a11y.font")}
              pista={t("a11y.fontHint")}
              marcado={ajustes.font === "legible"}
              alCambiar={(v) => actualizar("font", v ? "legible" : "default")}
            />
            <Interruptor
              etiqueta={t("a11y.spacing")}
              pista={t("a11y.spacingHint")}
              marcado={ajustes.spacing === "wide"}
              alCambiar={(v) => actualizar("spacing", v ? "wide" : "normal")}
            />
            <Interruptor
              etiqueta={t("a11y.links")}
              pista={t("a11y.linksHint")}
              marcado={ajustes.links === "underline"}
              alCambiar={(v) => actualizar("links", v ? "underline" : "normal")}
            />
            <Interruptor
              etiqueta={t("a11y.motion")}
              pista={t("a11y.motionHint")}
              marcado={ajustes.motion === "reduced"}
              alCambiar={(v) => actualizar("motion", v ? "reduced" : "normal")}
            />
          </div>

          <button
            type="button"
            disabled={esA11yPredeterminado(ajustes)}
            onClick={() => establecerAjustes(AJUSTES_PREDETERMINADOS_A11Y)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 border border-foreground px-4 py-2 font-display text-base font-bold italic uppercase tracking-wide transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={16} aria-hidden="true" />
            {t("a11y.reset")}
          </button>

          <p className="mt-3 text-xs text-muted-foreground">{t("a11y.note")}</p>
        </div>
      )}

      <button
        ref={refBoton}
        type="button"
        onClick={() => establecerAbierto((o) => !o)}
        aria-expanded={abierto}
        aria-controls={idPanel}
        aria-label={t("a11y.open")}
        title={t("a11y.title")}
        className="fixed bottom-4 right-4 z-40 inline-flex size-12 items-center justify-center bg-brand text-white shadow-lg ring-2 ring-foreground/70 transition-colors hover:bg-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
      >
        <Accessibility size={26} aria-hidden="true" />
      </button>
    </div>
  )
}