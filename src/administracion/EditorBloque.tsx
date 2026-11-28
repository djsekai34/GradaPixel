import { useId, type ReactNode } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import IncrustacionTuit from "@/componentes/articulos/IncrustacionTuit"
import { esAlineacionVacia } from "@/biblioteca/alineacion"
import { esHtmlVacio } from "@/biblioteca/texto-enriquecido"
import { esTablaVacia } from "@/biblioteca/tabla"
import { analizarUrlTuit } from "@/biblioteca/tuit"
import { analizarIdYoutube, urlSeguro, ID_YOUTUBE } from "@/biblioteca/url"
import type { BloqueEditor } from "./bloques"
import { resumir } from "./resumen-bloque"
import CamposCredito from "./CamposCredito"
import EditorAlineacion from "./EditorAlineacion"
import SubidaMultimedia from "./SubidaMultimedia"
import EditorTextoEnriquecido from "./EditorTextoEnriquecido"
import EditorTabla from "./EditorTabla"
import { claseBoton, claseBotonPeligro, claseEntrada } from "./estilos"
import { esParrillaVacia } from "@/biblioteca/parrilla"
import EditorParrilla from "./EditorParrilla"

const etiquetas: Record<BloqueEditor["type"], string> = {
  paragraph: "Párrafo",
  richtext: "Texto",
  heading: "Subtítulo",
  quote: "Cita",
  image: "Imagen",
  video: "Vídeo de YouTube",
  "upload-video": "Vídeo propio",
  table: "Tabla",
  tweet: "Tuit de X",
  lineup: "Alineación",
  grid: "Parrilla F1"
}

function Campo({ id, etiqueta, children }: { id: string; etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">
        {etiqueta}
      </label>
      {children}
    </div>
  )
}

function tieneContenido(b: BloqueEditor): boolean {
  if (b.type === "richtext") return !esHtmlVacio(b.html)
  if (b.type === "table") return !esTablaVacia(b.rows)
  if (b.type === "tweet") return b.url.trim() !== ""
  if (b.type === "lineup") return !esAlineacionVacia(b.lineup)
  if ("text" in b) return b.text.trim() !== ""
  if ("src" in b) return b.src !== ""
    if (b.type === "grid") return !esParrillaVacia(b.grid)
  return b.youtubeId !== ""
}

interface Propiedades {
  bloque: BloqueEditor
  indice: number
  esPrimero: boolean
  esUltimo: boolean
  achicado?: boolean // si el bloque está achicado (una sola línea)
  alAlternarColapso?: () => void
  siguienteEsAlineacion?: boolean // si el bloque de debajo es otra alineación
  emparejadoConPrevio?: boolean // si esta alineación ya se ve junto a la de arriba
  alAgregarPareja?: () => void // añade otra alineación justo debajo, al lado de esta
  alCambiar: (bloque: BloqueEditor) => void
  alMover: (sentido: -1 | 1) => void
  alQuitar: () => void
}

export default function EditorBloque({
  bloque,
  indice,
  esPrimero,
  esUltimo,
  achicado = false,
  alAlternarColapso,
  siguienteEsAlineacion = false,
  emparejadoConPrevio = false,
  alAgregarPareja,
  alCambiar,
  alMover,
  alQuitar,
}: Propiedades) {
  const uid = useId()
  const idCuerpo = `${uid}-body`
  let cuerpo: ReactNode = null

  // Achicado, el cuerpo no se dibuja: solo se enseña el resumen
  if (!achicado) {
    switch (bloque.type) {
      case "paragraph":
        cuerpo = (
          <Campo id={`${uid}-text`} etiqueta="Texto">
            <textarea
              id={`${uid}-text`}
              rows={6}
              value={bloque.text}
              onChange={(e) => alCambiar({ ...bloque, text: e.target.value })}
              className={claseEntrada}
            />
          </Campo>
        )
        break

      case "richtext":
        cuerpo = (
          <EditorTextoEnriquecido
            etiqueta={`Texto del bloque ${indice + 1}`}
            valor={bloque.html}
            alCambiar={(html) => alCambiar({ ...bloque, html })}
          />
        )
        break

      case "heading":
        cuerpo = (
          <Campo id={`${uid}-text`} etiqueta="Subtítulo">
            <input
              id={`${uid}-text`}
              value={bloque.text}
              maxLength={200}
              onChange={(e) => alCambiar({ ...bloque, text: e.target.value })}
              className={claseEntrada}
            />
          </Campo>
        )
        break

      case "quote":
        cuerpo = (
          <div className="space-y-3">
            <Campo id={`${uid}-text`} etiqueta="Cita">
              <textarea
                id={`${uid}-text`}
                rows={3}
                value={bloque.text}
                onChange={(e) => alCambiar({ ...bloque, text: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            <Campo id={`${uid}-author`} etiqueta="Quién lo dice (opcional)">
              <input
                id={`${uid}-author`}
                value={bloque.author ?? ""}
                maxLength={120}
                onChange={(e) => alCambiar({ ...bloque, author: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
          </div>
        )
        break

      case "image": {
        const vistaPrevia = urlSeguro(bloque.src)
        cuerpo = (
          <div className="space-y-3">
            {vistaPrevia && <img src={vistaPrevia} alt="" className="max-h-48 w-auto" />}
            <SubidaMultimedia clase="image" alSubirArchivo={(url) => alCambiar({ ...bloque, src: url })} />
            <Campo id={`${uid}-src`} etiqueta="O pega la dirección de una imagen (https://…)">
              <input
                id={`${uid}-src`}
                value={bloque.src}
                onChange={(e) => alCambiar({ ...bloque, src: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            <Campo id={`${uid}-alt`} etiqueta="Descripción de la imagen (obligatoria, para accesibilidad)">
              <input
                id={`${uid}-alt`}
                value={bloque.alt}
                maxLength={200}
                onChange={(e) => alCambiar({ ...bloque, alt: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            <Campo id={`${uid}-caption`} etiqueta="Pie de foto (opcional)">
              <input
                id={`${uid}-caption`}
                value={bloque.caption ?? ""}
                maxLength={300}
                onChange={(e) => alCambiar({ ...bloque, caption: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            <CamposCredito
              etiquetaTexto="Crédito de la foto: nombre o usuario (opcional)"
              valor={{
                text: bloque.credit ?? "",
                url: bloque.creditUrl ?? "",
                platform: bloque.creditPlatform ?? "auto",
              }}
              alCambiar={(v) =>
                alCambiar({ ...bloque, credit: v.text, creditUrl: v.url, creditPlatform: v.platform })
              }
            />
          </div>
        )
        break
      }

      case "video": {
        const valido = ID_YOUTUBE.test(bloque.youtubeId)
        cuerpo = (
          <div className="space-y-3">
            <Campo id={`${uid}-yt`} etiqueta="Enlace del vídeo de YouTube">
              <input
                id={`${uid}-yt`}
                value={bloque.youtubeId}
                placeholder="https://www.youtube.com/watch?v=…"
                onChange={(e) => {
                  const bruto = e.target.value
                  alCambiar({ ...bloque, youtubeId: analizarIdYoutube(bruto) ?? bruto.trim() })
                }}
                className={claseEntrada}
              />
            </Campo>
            {bloque.youtubeId !== "" && (
              <p className={`text-sm ${valido ? "text-muted-foreground" : "text-destructive"}`}>
                {valido
                  ? `Vídeo reconocido (${bloque.youtubeId}).`
                  : "No reconozco este enlace. Pega el enlace completo del vídeo."}
              </p>
            )}
            {valido && (
              <div className="aspect-video w-full max-w-md bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${bloque.youtubeId}`}
                  title="Vista previa del vídeo"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            )}
            <Campo id={`${uid}-title`} etiqueta="Título del vídeo (para accesibilidad)">
              <input
                id={`${uid}-title`}
                value={bloque.title}
                maxLength={200}
                onChange={(e) => alCambiar({ ...bloque, title: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            <Campo id={`${uid}-caption`} etiqueta="Pie del vídeo (opcional)">
              <input
                id={`${uid}-caption`}
                value={bloque.caption ?? ""}
                maxLength={300}
                onChange={(e) => alCambiar({ ...bloque, caption: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
          </div>
        )
        break
      }

      case "upload-video": {
        const vistaPrevia = urlSeguro(bloque.src)
        cuerpo = (
          <div className="space-y-3">
            {vistaPrevia && <video src={vistaPrevia} controls preload="metadata" className="max-h-64 w-auto" />}
            <SubidaMultimedia clase="video" alSubirArchivo={(url) => alCambiar({ ...bloque, src: url })} />
            <Campo id={`${uid}-title`} etiqueta="Título del vídeo (para accesibilidad)">
              <input
                id={`${uid}-title`}
                value={bloque.title}
                maxLength={200}
                onChange={(e) => alCambiar({ ...bloque, title: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            <Campo id={`${uid}-caption`} etiqueta="Pie del vídeo (opcional)">
              <input
                id={`${uid}-caption`}
                value={bloque.caption ?? ""}
                maxLength={300}
                onChange={(e) => alCambiar({ ...bloque, caption: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
          </div>
        )
        break
      }

      case "table":
        cuerpo = (
          <EditorTabla
            valor={{ header: bloque.header, rows: bloque.rows, caption: bloque.caption ?? "" }}
            alCambiar={(v) => alCambiar({ ...bloque, header: v.header, rows: v.rows, caption: v.caption })}
          />
        )
        break

      case "tweet": {
        const tuit = analizarUrlTuit(bloque.url)
        cuerpo = (
          <div className="space-y-3">
            <Campo id={`${uid}-tweet`} etiqueta="Enlace del tuit">
              <input
                id={`${uid}-tweet`}
                value={bloque.url}
                placeholder="https://x.com/usuario/status/123456789"
                onChange={(e) => alCambiar({ ...bloque, url: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
            {bloque.url.trim() !== "" && (
              <p className={`text-sm ${tuit ? "text-muted-foreground" : "text-destructive"}`}>
                {tuit
                  ? `Tuit reconocido: @${tuit.user}.`
                  : "No reconozco este enlace. Pega el enlace completo del tuit, con el formato https://x.com/usuario/status/123…"}
              </p>
            )}
            {tuit && (
              <div className="max-w-xl">
                <IncrustacionTuit key={tuit.id} url={tuit.url} />
              </div>
            )}
            <Campo id={`${uid}-caption`} etiqueta="Pie del tuit (opcional)">
              <input
                id={`${uid}-caption`}
                value={bloque.caption ?? ""}
                maxLength={300}
                onChange={(e) => alCambiar({ ...bloque, caption: e.target.value })}
                className={claseEntrada}
              />
            </Campo>
          </div>
        )
        break
      }

      case "lineup":
        cuerpo = (
          <div className="space-y-4">
            <div className="space-y-2 border border-border bg-muted/30 p-3">
              {emparejadoConPrevio ? (
                <p className="text-sm">
                  Esta alineación se ve <strong>junto a la de arriba</strong>, una al lado de la otra.
                </p>
              ) : (
                <>
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={bloque.pairWithNext === true}
                      onChange={(e) => alCambiar({ ...bloque, pairWithNext: e.target.checked })}
                      className="mt-0.5 size-4 shrink-0 accent-azul"
                    />
                    <span>
                      <strong>Mostrar junto a la siguiente alineación</strong> (una al lado de la otra)
                    </span>
                  </label>

                  {bloque.pairWithNext && siguienteEsAlineacion && (
                    <p className="text-xs text-muted-foreground">
                      Se verá junto a la alineación del bloque de abajo. En el móvil se ven una debajo de
                      la otra.
                    </p>
                  )}
                  {bloque.pairWithNext && !siguienteEsAlineacion && (
                    <p role="alert" className="text-xs text-destructive">
                      Ahora mismo no hay otra alineación justo debajo, así que esta se verá sola.
                    </p>
                  )}

                  {alAgregarPareja && !siguienteEsAlineacion && (
                    <button type="button" onClick={alAgregarPareja} className={claseBoton}>
                      + Añadir otra alineación al lado
                    </button>
                  )}
                </>
              )}
            </div>

            <EditorAlineacion
              valor={bloque.lineup}
              idProcedencia={bloque.sourceId ?? null}
              alCambiar={(alineacion, idProcedencia) =>
                alCambiar({ ...bloque, lineup: alineacion, sourceId: idProcedencia ?? undefined })
              }
            />
          </div>
        )
        break
              case "grid":
        cuerpo = (
          <EditorParrilla
            valor={bloque.grid}
            idProcedencia={bloque.sourceId ?? null}
            alCambiar={(parrilla, idProcedencia) => alCambiar({ ...bloque, grid: parrilla, sourceId: idProcedencia ?? undefined })}
          />
        )
        break
    }
  }

  const resumen = achicado ? resumir(bloque, emparejadoConPrevio, siguienteEsAlineacion) : null

  return (
    <li className={`border border-border bg-card ${achicado ? "px-4 py-2" : "p-4"}`}>
      <div className={`flex flex-wrap items-center gap-2 ${achicado ? "" : "mb-3"}`}>
        <span className="-skew-x-12 bg-brand px-3 py-0.5 font-display text-sm font-bold uppercase italic text-white">
          {indice + 1}. {etiquetas[bloque.type]}
        </span>

        {resumen && (
          <span className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-sm text-muted-foreground">
            {resumen.thumb && (
              <img src={resumen.thumb} alt="" className="h-8 w-12 shrink-0 object-cover" />
            )}
            <span className="truncate">{resumen.text}</span>
          </span>
        )}

        <div className="ml-auto flex flex-wrap gap-2">
          {alAlternarColapso && (
            <button
              type="button"
              onClick={alAlternarColapso}
              aria-expanded={!achicado}
              aria-controls={achicado ? undefined : idCuerpo}
              aria-label={achicado ? `Desplegar el bloque ${indice + 1}` : `Achicar el bloque ${indice + 1}`}
              className={`${claseBoton} inline-flex items-center gap-1`}
            >
              {achicado ? (
                <ChevronDown size={16} aria-hidden="true" />
              ) : (
                <ChevronUp size={16} aria-hidden="true" />
              )}
              {achicado ? "Desplegar" : "Achicar"}
            </button>
          )}
          {/* Las flechas y «Eliminar» se quedan visibles aunque el bloque esté achicado */}
          <button
            type="button"
            data-move={`${bloque._id}-up`}
            disabled={esPrimero}
            onClick={() => alMover(-1)}
            aria-label={`Subir el bloque ${indice + 1}`}
            className={claseBoton}
          >
            ↑
          </button>
          <button
            type="button"
            data-move={`${bloque._id}-down`}
            disabled={esUltimo}
            onClick={() => alMover(1)}
            aria-label={`Bajar el bloque ${indice + 1}`}
            className={claseBoton}
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => {
              if (!tieneContenido(bloque) || window.confirm("¿Eliminar este bloque?")) alQuitar()
            }}
            aria-label={`Eliminar el bloque ${indice + 1}`}
            className={claseBotonPeligro}
          >
            Eliminar
          </button>
        </div>
      </div>

      {!achicado && <div id={idCuerpo}>{cuerpo}</div>}
    </li>
  )
}