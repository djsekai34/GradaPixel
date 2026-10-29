import { useRef, useState } from "react"
import { Link as LinkIcon, Search, X } from "lucide-react"
import type { PrepMode } from "@/lib/image-prep"
import { importImage, searchPlayers, uploadPhoto, type PlayerHit } from "@/lib/lineup-api"
import { buttonClass, dangerButtonClass, inputClass } from "./ui"

interface Props {
  label: string // para accesibilidad, por ejemplo «Foto del jugador 3»
  value: string
  // Un solo aviso con la foto y, si viene de la búsqueda, los datos del jugador
  onChange: (url: string, hit?: PlayerHit) => void
  shape?: "round" | "square"
  searchName?: string // si se da, aparece «Buscar foto»
}

type Busy = null | "upload" | "link" | "search" | "import"

export default function PhotoField({ label, value, onChange, shape = "round", searchName }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showLink, setShowLink] = useState(false)
  const [link, setLink] = useState("")
  const [hits, setHits] = useState<PlayerHit[] | null>(null)

  // Las caras se recortan a cabeza y hombros; los escudos solo se reducen
  const mode: PrepMode = shape === "round" ? "face" : "crest"

  const thumbClass =
    shape === "round"
      ? "size-11 shrink-0 rounded-full border border-border object-cover"
      : "size-11 shrink-0 border border-border bg-muted object-contain p-0.5"

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy("upload")
    setMessage(null)
    try {
      onChange(await uploadPhoto(file, mode))
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se ha podido subir la foto.")
    } finally {
      setBusy(null)
    }
  }

  async function useLink() {
    const url = link.trim()
    if (!/^https:\/\//i.test(url)) {
      setMessage("El enlace tiene que empezar por https://")
      return
    }
    setBusy("link")
    setMessage(null)
    try {
      onChange(await importImage(url, mode))
      setLink("")
      setShowLink(false)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se ha podido usar ese enlace.")
    } finally {
      setBusy(null)
    }
  }

  async function findPhoto() {
    const name = (searchName ?? "").trim()
    if (name.length < 2) {
      setMessage("Escribe primero el nombre (al menos 2 letras).")
      return
    }
    setBusy("search")
    setMessage(null)
    setHits(null)
    try {
      const found = await searchPlayers(name)
      setHits(found)
      if (found.length === 0) {
        setMessage("No hay fotos para ese nombre. Prueba con el apellido, o sube o pega la foto tú.")
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se ha podido buscar.")
    } finally {
      setBusy(null)
    }
  }

  async function chooseHit(hit: PlayerHit, url: string) {
    setBusy("import")
    setMessage(null)
    try {
      onChange(await importImage(url, "face"), hit)
      setHits(null)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se ha podido importar la foto.")
    } finally {
      setBusy(null)
    }
  }

  const working = busy !== null

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {value ? (
          <img src={value} alt="" className={thumbClass} />
        ) : (
          <span
            aria-hidden="true"
            className={`${thumbClass} inline-flex items-center justify-center border-dashed text-[0.65rem] text-muted-foreground`}
          >
            Sin foto
          </span>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ""
            void onFile(file)
          }}
        />
        <button
          type="button"
          disabled={working}
          aria-label={`Subir ${label.toLowerCase()}`}
          onClick={() => fileRef.current?.click()}
          className={buttonClass}
        >
          {busy === "upload" ? "Procesando…" : "Subir"}
        </button>
        <button
          type="button"
          disabled={working}
          aria-expanded={showLink}
          aria-label={`Pegar el enlace de ${label.toLowerCase()}`}
          onClick={() => setShowLink((s) => !s)}
          className={`${buttonClass} inline-flex items-center gap-1.5`}
        >
          <LinkIcon size={14} aria-hidden="true" />
          Enlace
        </button>
        {searchName !== undefined && (
          <button
            type="button"
            disabled={working}
            aria-label={`Buscar ${label.toLowerCase()}`}
            onClick={() => void findPhoto()}
            className={`${buttonClass} inline-flex items-center gap-1.5`}
          >
            <Search size={14} aria-hidden="true" />
            {busy === "search" ? "Buscando…" : "Buscar"}
          </button>
        )}
        {value && (
          <button
            type="button"
            disabled={working}
            aria-label={`Quitar ${label.toLowerCase()}`}
            onClick={() => onChange("")}
            className={dangerButtonClass}
          >
            Quitar
          </button>
        )}
      </div>

      {showLink && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label={`Enlace de ${label.toLowerCase()}`}
            value={link}
            placeholder="https://…/foto.png"
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              // Intro usa el enlace, y no guarda todo el artículo
              if (e.key === "Enter") {
                e.preventDefault()
                void useLink()
              }
            }}
            className={`${inputClass} min-w-56 flex-1`}
          />
          <button type="button" disabled={working} onClick={() => void useLink()} className={buttonClass}>
            {busy === "link" ? "Procesando…" : "Usar enlace"}
          </button>
        </div>
      )}

      {busy === "import" && (
        <p role="status" className="text-xs text-muted-foreground">
          Descargando y preparando la foto…
        </p>
      )}
      {message && (
        <p role="alert" className="text-xs text-destructive">
          {message}
        </p>
      )}

      {hits && hits.length > 0 && (
        <div className="border border-border p-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">Elige una foto</p>
            <button
              type="button"
              onClick={() => setHits(null)}
              aria-label="Cerrar la búsqueda de fotos"
              className="inline-flex size-8 items-center justify-center border border-border hover:border-foreground"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-2 space-y-2">
            {hits.map((hit) => (
              <li key={hit.id || hit.name} className="flex flex-wrap items-center gap-3 border border-border p-2">
                <div className="min-w-40 flex-1 text-sm">
                  <p className="font-bold">{hit.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[hit.team, hit.position, hit.sport].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {[
                  { url: hit.cutout, label: "Recorte" },
                  { url: hit.thumb, label: "Foto" },
                ].map(
                  (option) =>
                    option.url && (
                      <button
                        key={option.label}
                        type="button"
                        disabled={working}
                        onClick={() => void chooseHit(hit, option.url as string)}
                        aria-label={`Usar ${option.label.toLowerCase()} de ${hit.name}`}
                        className="border border-border p-1 text-center text-xs transition-colors hover:border-azul disabled:opacity-50"
                      >
                        <img
                          src={option.url}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="mx-auto h-16 w-16 bg-[#0a2a52] object-cover"
                        />
                        {option.label}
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