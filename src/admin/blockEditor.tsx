import { useId, type ReactNode } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import TweetEmbed from "@/components/articles/TweetEmbed"
import { isLineupEmpty } from "@/lib/lineup"
import { isHtmlEmpty } from "@/lib/richtext"
import { isTableEmpty } from "@/lib/table"
import { parseTweetUrl } from "@/lib/tweet"
import { parseYoutubeId, safeUrl, YOUTUBE_ID } from "@/lib/url"
import type { EditorBlock } from "./blocks"
import { summarize } from "./block-summary"
import CreditFields from "./creditFields"
import LineupEditor from "./LineupEditor"
import MediaUpload from "./mediaupload"
import RichTextEditor from "./RichTextEditor"
import TableEditor from "./TableEditor"
import { buttonClass, dangerButtonClass, inputClass } from "./ui"

const labels: Record<EditorBlock["type"], string> = {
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
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">
        {label}
      </label>
      {children}
    </div>
  )
}

function hasContent(b: EditorBlock): boolean {
  if (b.type === "richtext") return !isHtmlEmpty(b.html)
  if (b.type === "table") return !isTableEmpty(b.rows)
  if (b.type === "tweet") return b.url.trim() !== ""
  if (b.type === "lineup") return !isLineupEmpty(b.lineup)
  if ("text" in b) return b.text.trim() !== ""
  if ("src" in b) return b.src !== ""
  return b.youtubeId !== ""
}

interface Props {
  block: EditorBlock
  index: number
  isFirst: boolean
  isLast: boolean
  collapsed?: boolean // si el bloque está achicado (una sola línea)
  onToggleCollapse?: () => void
  nextIsLineup?: boolean // si el bloque de debajo es otra alineación
  pairedWithPrev?: boolean // si esta alineación ya se ve junto a la de arriba
  onAddPair?: () => void // añade otra alineación justo debajo, al lado de esta
  onChange: (block: EditorBlock) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}

export default function BlockEditor({
  block,
  index,
  isFirst,
  isLast,
  collapsed = false,
  onToggleCollapse,
  nextIsLineup = false,
  pairedWithPrev = false,
  onAddPair,
  onChange,
  onMove,
  onRemove,
}: Props) {
  const uid = useId()
  const bodyId = `${uid}-body`
  let body: ReactNode = null

  // Achicado, el cuerpo no se dibuja: solo se enseña el resumen
  if (!collapsed) {
    switch (block.type) {
      case "paragraph":
        body = (
          <Field id={`${uid}-text`} label="Texto">
            <textarea
              id={`${uid}-text`}
              rows={6}
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              className={inputClass}
            />
          </Field>
        )
        break

      case "richtext":
        body = (
          <RichTextEditor
            label={`Texto del bloque ${index + 1}`}
            value={block.html}
            onChange={(html) => onChange({ ...block, html })}
          />
        )
        break

      case "heading":
        body = (
          <Field id={`${uid}-text`} label="Subtítulo">
            <input
              id={`${uid}-text`}
              value={block.text}
              maxLength={200}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              className={inputClass}
            />
          </Field>
        )
        break

      case "quote":
        body = (
          <div className="space-y-3">
            <Field id={`${uid}-text`} label="Cita">
              <textarea
                id={`${uid}-text`}
                rows={3}
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field id={`${uid}-author`} label="Quién lo dice (opcional)">
              <input
                id={`${uid}-author`}
                value={block.author ?? ""}
                maxLength={120}
                onChange={(e) => onChange({ ...block, author: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        )
        break

      case "image": {
        const preview = safeUrl(block.src)
        body = (
          <div className="space-y-3">
            {preview && <img src={preview} alt="" className="max-h-48 w-auto" />}
            <MediaUpload kind="image" onUploaded={(url) => onChange({ ...block, src: url })} />
            <Field id={`${uid}-src`} label="O pega la dirección de una imagen (https://…)">
              <input
                id={`${uid}-src`}
                value={block.src}
                onChange={(e) => onChange({ ...block, src: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field id={`${uid}-alt`} label="Descripción de la imagen (obligatoria, para accesibilidad)">
              <input
                id={`${uid}-alt`}
                value={block.alt}
                maxLength={200}
                onChange={(e) => onChange({ ...block, alt: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field id={`${uid}-caption`} label="Pie de foto (opcional)">
              <input
                id={`${uid}-caption`}
                value={block.caption ?? ""}
                maxLength={300}
                onChange={(e) => onChange({ ...block, caption: e.target.value })}
                className={inputClass}
              />
            </Field>
            <CreditFields
              textLabel="Crédito de la foto: nombre o usuario (opcional)"
              value={{
                text: block.credit ?? "",
                url: block.creditUrl ?? "",
                platform: block.creditPlatform ?? "auto",
              }}
              onChange={(v) =>
                onChange({ ...block, credit: v.text, creditUrl: v.url, creditPlatform: v.platform })
              }
            />
          </div>
        )
        break
      }

      case "video": {
        const valid = YOUTUBE_ID.test(block.youtubeId)
        body = (
          <div className="space-y-3">
            <Field id={`${uid}-yt`} label="Enlace del vídeo de YouTube">
              <input
                id={`${uid}-yt`}
                value={block.youtubeId}
                placeholder="https://www.youtube.com/watch?v=…"
                onChange={(e) => {
                  const raw = e.target.value
                  onChange({ ...block, youtubeId: parseYoutubeId(raw) ?? raw.trim() })
                }}
                className={inputClass}
              />
            </Field>
            {block.youtubeId !== "" && (
              <p className={`text-sm ${valid ? "text-muted-foreground" : "text-destructive"}`}>
                {valid
                  ? `Vídeo reconocido (${block.youtubeId}).`
                  : "No reconozco este enlace. Pega el enlace completo del vídeo."}
              </p>
            )}
            {valid && (
              <div className="aspect-video w-full max-w-md bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${block.youtubeId}`}
                  title="Vista previa del vídeo"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            )}
            <Field id={`${uid}-title`} label="Título del vídeo (para accesibilidad)">
              <input
                id={`${uid}-title`}
                value={block.title}
                maxLength={200}
                onChange={(e) => onChange({ ...block, title: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field id={`${uid}-caption`} label="Pie del vídeo (opcional)">
              <input
                id={`${uid}-caption`}
                value={block.caption ?? ""}
                maxLength={300}
                onChange={(e) => onChange({ ...block, caption: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        )
        break
      }

      case "upload-video": {
        const preview = safeUrl(block.src)
        body = (
          <div className="space-y-3">
            {preview && <video src={preview} controls preload="metadata" className="max-h-64 w-auto" />}
            <MediaUpload kind="video" onUploaded={(url) => onChange({ ...block, src: url })} />
            <Field id={`${uid}-title`} label="Título del vídeo (para accesibilidad)">
              <input
                id={`${uid}-title`}
                value={block.title}
                maxLength={200}
                onChange={(e) => onChange({ ...block, title: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field id={`${uid}-caption`} label="Pie del vídeo (opcional)">
              <input
                id={`${uid}-caption`}
                value={block.caption ?? ""}
                maxLength={300}
                onChange={(e) => onChange({ ...block, caption: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        )
        break
      }

      case "table":
        body = (
          <TableEditor
            value={{ header: block.header, rows: block.rows, caption: block.caption ?? "" }}
            onChange={(v) => onChange({ ...block, header: v.header, rows: v.rows, caption: v.caption })}
          />
        )
        break

      case "tweet": {
        const tweet = parseTweetUrl(block.url)
        body = (
          <div className="space-y-3">
            <Field id={`${uid}-tweet`} label="Enlace del tuit">
              <input
                id={`${uid}-tweet`}
                value={block.url}
                placeholder="https://x.com/usuario/status/123456789"
                onChange={(e) => onChange({ ...block, url: e.target.value })}
                className={inputClass}
              />
            </Field>
            {block.url.trim() !== "" && (
              <p className={`text-sm ${tweet ? "text-muted-foreground" : "text-destructive"}`}>
                {tweet
                  ? `Tuit reconocido: @${tweet.user}.`
                  : "No reconozco este enlace. Pega el enlace completo del tuit, con el formato https://x.com/usuario/status/123…"}
              </p>
            )}
            {tweet && (
              <div className="max-w-xl">
                <TweetEmbed key={tweet.id} url={tweet.url} />
              </div>
            )}
            <Field id={`${uid}-caption`} label="Pie del tuit (opcional)">
              <input
                id={`${uid}-caption`}
                value={block.caption ?? ""}
                maxLength={300}
                onChange={(e) => onChange({ ...block, caption: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        )
        break
      }

      case "lineup":
        body = (
          <div className="space-y-4">
            <div className="space-y-2 border border-border bg-muted/30 p-3">
              {pairedWithPrev ? (
                <p className="text-sm">
                  Esta alineación se ve <strong>junto a la de arriba</strong>, una al lado de la otra.
                </p>
              ) : (
                <>
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={block.pairWithNext === true}
                      onChange={(e) => onChange({ ...block, pairWithNext: e.target.checked })}
                      className="mt-0.5 size-4 shrink-0 accent-azul"
                    />
                    <span>
                      <strong>Mostrar junto a la siguiente alineación</strong> (una al lado de la otra)
                    </span>
                  </label>

                  {block.pairWithNext && nextIsLineup && (
                    <p className="text-xs text-muted-foreground">
                      Se verá junto a la alineación del bloque de abajo. En el móvil se ven una debajo de
                      la otra.
                    </p>
                  )}
                  {block.pairWithNext && !nextIsLineup && (
                    <p role="alert" className="text-xs text-destructive">
                      Ahora mismo no hay otra alineación justo debajo, así que esta se verá sola.
                    </p>
                  )}

                  {onAddPair && !nextIsLineup && (
                    <button type="button" onClick={onAddPair} className={buttonClass}>
                      + Añadir otra alineación al lado
                    </button>
                  )}
                </>
              )}
            </div>

            <LineupEditor
              value={block.lineup}
              sourceId={block.sourceId ?? null}
              onChange={(lineup, sourceId) =>
                onChange({ ...block, lineup, sourceId: sourceId ?? undefined })
              }
            />
          </div>
        )
        break
    }
  }

  const summary = collapsed ? summarize(block, pairedWithPrev, nextIsLineup) : null

  return (
    <li className={`border border-border bg-card ${collapsed ? "px-4 py-2" : "p-4"}`}>
      <div className={`flex flex-wrap items-center gap-2 ${collapsed ? "" : "mb-3"}`}>
        <span className="-skew-x-12 bg-brand px-3 py-0.5 font-display text-sm font-bold uppercase italic text-white">
          {index + 1}. {labels[block.type]}
        </span>

        {summary && (
          <span className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-sm text-muted-foreground">
            {summary.thumb && (
              <img src={summary.thumb} alt="" className="h-8 w-12 shrink-0 object-cover" />
            )}
            <span className="truncate">{summary.text}</span>
          </span>
        )}

        <div className="ml-auto flex flex-wrap gap-2">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={!collapsed}
              aria-controls={collapsed ? undefined : bodyId}
              aria-label={collapsed ? `Desplegar el bloque ${index + 1}` : `Achicar el bloque ${index + 1}`}
              className={`${buttonClass} inline-flex items-center gap-1`}
            >
              {collapsed ? (
                <ChevronDown size={16} aria-hidden="true" />
              ) : (
                <ChevronUp size={16} aria-hidden="true" />
              )}
              {collapsed ? "Desplegar" : "Achicar"}
            </button>
          )}
          {/* Las flechas y «Eliminar» se quedan visibles aunque el bloque esté achicado */}
          <button
            type="button"
            data-move={`${block._id}-up`}
            disabled={isFirst}
            onClick={() => onMove(-1)}
            aria-label={`Subir el bloque ${index + 1}`}
            className={buttonClass}
          >
            ↑
          </button>
          <button
            type="button"
            data-move={`${block._id}-down`}
            disabled={isLast}
            onClick={() => onMove(1)}
            aria-label={`Bajar el bloque ${index + 1}`}
            className={buttonClass}
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => {
              if (!hasContent(block) || window.confirm("¿Eliminar este bloque?")) onRemove()
            }}
            aria-label={`Eliminar el bloque ${index + 1}`}
            className={dangerButtonClass}
          >
            Eliminar
          </button>
        </div>
      </div>

      {!collapsed && <div id={bodyId}>{body}</div>}
    </li>
  )
}