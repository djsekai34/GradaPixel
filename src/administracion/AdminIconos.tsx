import { useState, type ChangeEvent, type FormEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import MascaraIcono from "@/componentes/articulos/MascaraIcono"
import {
  crearIconoCredito,
  borrarIconoCredito,
  archivoAUrlDatosIcono,
  mensajeErrorIcono,
} from "@/biblioteca/iconos-credito"
import { informacionPlataforma, ordenPlataforma } from "@/biblioteca/plataformas-credito"
import { useIconosCredito } from "@/biblioteca/consultas"
import { convertirEnSlug } from "@/biblioteca/slug"
import { claseBotonPeligro, claseEntrada, claseBotonPrincipal } from "./estilos"

function slugIcono(etiqueta: string): string {
  return convertirEnSlug(etiqueta).slice(0, 40).replace(/-+$/, "")
}

// Muestra el icono sobre fondo claro y sobre fondo oscuro, como se verá en la web
function Muestras({ urlDatos }: { urlDatos: string }) {
  return (
    <div className="flex gap-2">
      <div className="flex size-14 items-center justify-center border border-border bg-white text-black">
        <MascaraIcono urlDatos={urlDatos} className="size-8" />
      </div>
      <div className="flex size-14 items-center justify-center border border-border bg-black text-white">
        <MascaraIcono urlDatos={urlDatos} className="size-8" />
      </div>
    </div>
  )
}

function IconoNuevo() {
  const clienteConsulta = useQueryClient()
  const [etiqueta, establecerEtiqueta] = useState("")
  const [urlDatos, establecerUrlDatos] = useState<string | null>(null)
  const [errorArchivo, establecerErrorArchivo] = useState<string | null>(null)
  const [procesando, establecerProcesando] = useState(false)
  const [claveEntrada, establecerClaveEntrada] = useState(0)

  const slug = slugIcono(etiqueta)
  const valido = etiqueta.trim().length > 0 && etiqueta.trim().length <= 40 && slug.length > 0 && urlDatos !== null

  const crear = useMutation({
    mutationFn: () => {
      if (!urlDatos) throw new Error("Elige primero una imagen.")
      return crearIconoCredito({ slug, label: etiqueta.trim(), dataUrl: urlDatos })
    },
    onSuccess: () => {
      establecerEtiqueta("")
      establecerUrlDatos(null)
      establecerErrorArchivo(null)
      establecerClaveEntrada((k) => k + 1) // vacía el selector de archivo
      void clienteConsulta.invalidateQueries({ queryKey: ["credit-icons"] })
    },
  })

  async function alArchivo(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    establecerUrlDatos(null)
    establecerErrorArchivo(null)
    if (!archivo) return

    establecerProcesando(true)
    try {
      establecerUrlDatos(await archivoAUrlDatosIcono(archivo))
    } catch (fallo) {
      establecerErrorArchivo(fallo instanceof Error ? fallo.message : "No se ha podido procesar la imagen.")
    } finally {
      establecerProcesando(false)
    }
  }

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (valido) crear.mutate()
  }

  return (
    <form onSubmit={alEnviar} className="space-y-4 border border-border bg-card p-4">
      <h2 className="font-display text-2xl font-bold italic uppercase">
        Añadir <span className="text-azul">icono</span>
      </h2>

      <div>
        <label htmlFor="icon-file" className="mb-1 block text-sm font-bold">
          Imagen (PNG, WebP o SVG con el fondo transparente)
        </label>
        <input
          key={claveEntrada}
          id="icon-file"
          type="file"
          accept="image/png,image/webp,image/svg+xml"
          onChange={(e) => void alArchivo(e)}
          className="block w-full text-sm file:mr-3 file:border file:border-border file:bg-background file:px-3 file:py-2 file:text-sm"
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Solo cuenta la forma del icono: se pintará de blanco o de negro según el modo, aunque la
          imagen original sea de colores.
        </p>
        {procesando && <p className="mt-2 text-sm text-muted-foreground">Procesando…</p>}
        {errorArchivo && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {errorArchivo}
          </p>
        )}
      </div>

      {urlDatos && (
        <div>
          <p className="mb-1 text-sm font-bold">Así se verá</p>
          <Muestras urlDatos={urlDatos} />
        </div>
      )}

      <div>
        <label htmlFor="icon-label" className="mb-1 block text-sm font-bold">
          Nombre del icono
        </label>
        <input
          id="icon-label"
          value={etiqueta}
          maxLength={40}
          placeholder="Pinterest, Mastodon, Steam…"
          onChange={(e) => establecerEtiqueta(e.target.value)}
          className={claseEntrada}
        />
      </div>

      {crear.isError && (
        <p role="alert" className="text-sm text-destructive">
          {mensajeErrorIcono(crear.error)}
        </p>
      )}

      <button type="submit" disabled={!valido || crear.isPending} className={claseBotonPrincipal}>
        {crear.isPending ? "Añadiendo…" : "Añadir icono"}
      </button>
    </form>
  )
}

export default function AdminIconos() {
  const clienteConsulta = useQueryClient()
  const iconos = useIconosCredito()

  const quitar = useMutation({
    mutationFn: (slug: string) => borrarIconoCredito(slug),
    onSuccess: () => {
      void clienteConsulta.invalidateQueries({ queryKey: ["credit-icons"] })
    },
  })

  return (
    <section aria-label="Iconos">
      <title>Iconos | Administración</title>
      <h1 className="font-display text-4xl font-bold italic uppercase">Iconos</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Son los iconos que acompañan al crédito de las fotos. Se ven en blanco con el modo oscuro y
        en negro con el modo claro. Después de añadir uno, lo eliges en el desplegable «Icono» del
        crédito, dentro de «Mis iconos».
      </p>

      <div className="mt-6">
        <IconoNuevo />
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold italic uppercase">
        Mis <span className="text-azul">iconos</span>
      </h2>

      {iconos.isPending && <p className="mt-4 text-muted-foreground">Cargando…</p>}
      {iconos.isError && (
        <p role="alert" className="mt-4 text-destructive">
          No se han podido cargar los iconos. ¿Has ejecutado el SQL de la tabla de iconos?
        </p>
      )}
      {iconos.data && iconos.data.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">Todavía no has añadido ninguno.</p>
      )}

      {quitar.isError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {mensajeErrorIcono(quitar.error)}
        </p>
      )}

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {iconos.data?.map((i) => (
          <li key={i.slug} className="flex items-center gap-4 border border-border bg-card p-4">
            <Muestras urlDatos={i.dataUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-xl font-bold italic uppercase">{i.label}</p>
              <p className="truncate text-xs text-muted-foreground">custom:{i.slug}</p>
            </div>
            <button
              type="button"
              disabled={quitar.isPending}
              onClick={() => {
                if (
                  window.confirm(
`¿Borrar el icono «${i.label}»? Los créditos que lo usen se verán con el icono genérico de web.`                  )
                ) {
                  quitar.mutate(i.slug)
                }
              }}
              className={claseBotonPeligro}
            >
              Borrar
            </button>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 font-display text-2xl font-bold italic uppercase">
        Iconos <span className="text-azul">incluidos</span>
      </h2>
      <ul className="mt-4 flex flex-wrap gap-3">
        {ordenPlataforma.map((p) => {
          const { Icon: Icono, label: etiqueta } = informacionPlataforma[p]
          return (
            <li key={p} className="flex items-center gap-2 border border-border px-3 py-2 text-sm">
              <Icono className="size-4 text-foreground" aria-hidden="true" />
              {etiqueta}
            </li>
          )
        })}
      </ul>
    </section>
  )
}