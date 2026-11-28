import { useState, type FormEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { crearCategoria, borrarCategoria, mensajeError, actualizarCategoria } from "@/biblioteca/api"
import {
  coloresCategoria,
  opcionesColor,
  type Categoria,
  type ColorCategoria,
} from "@/biblioteca/categorias"
import { useCategorias } from "@/biblioteca/consultas"
import { esSlugValido, convertirEnSlug } from "@/biblioteca/slug"
import { claseBoton, claseBotonPeligro, claseEntrada, claseBotonPrincipal } from "./estilos"

function SelectorColor({
  valor,
  alCambiar,
}: {
  valor: ColorCategoria
  alCambiar: (c: ColorCategoria) => void
}) {
  return (
    <div role="radiogroup" aria-label="Color de la sección" className="flex flex-wrap gap-2">
      {opcionesColor.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={valor === c}
          aria-label={c}
          title={c}
          onClick={() => alCambiar(c)}
          className={`size-7 -skew-x-12 ${coloresCategoria[c]} ${
            valor === c ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""
          }`}
        />
      ))}
    </div>
  )
}

function SeccionNueva({ ordenSiguiente }: { ordenSiguiente: number }) {
  const clienteConsulta = useQueryClient()
  const [nombre, establecerNombre] = useState("")
  const [slug, establecerSlug] = useState("")
  const [tocado, establecerTocado] = useState(false)
  const [color, establecerColor] = useState<ColorCategoria>("azul")

  const slugFinal = tocado ? slug : convertirEnSlug(nombre)
  const valido = nombre.trim().length > 0 && nombre.trim().length <= 40 && esSlugValido(slugFinal)

  const mutacion = useMutation({
    mutationFn: () =>
      crearCategoria({ slug: slugFinal, name: nombre.trim(), color, sortOrder: ordenSiguiente }),
    onSuccess: () => {
      establecerNombre("")
      establecerSlug("")
      establecerTocado(false)
      establecerColor("azul")
      void clienteConsulta.invalidateQueries({ queryKey: ["categories"] })
    },
  })

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (valido) mutacion.mutate()
  }

  return (
    <form onSubmit={alEnviar} className="border border-border bg-card p-4">
      <h2 className="font-display text-2xl font-bold italic uppercase">
        Nueva <span className="text-azul">sección</span>
      </h2>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="new-name" className="mb-1 block text-sm font-bold">
            Nombre
          </label>
          <input
            id="new-name"
            value={nombre}
            maxLength={40}
            onChange={(e) => establecerNombre(e.target.value)}
            className={claseEntrada}
          />
        </div>
        <div>
          <label htmlFor="new-slug" className="mb-1 block text-sm font-bold">
            Dirección (URL)
          </label>
          <input
            id="new-slug"
            value={slugFinal}
            onChange={(e) => {
              establecerTocado(true)
              establecerSlug(convertirEnSlug(e.target.value))
            }}
            className={claseEntrada}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Será /categoria/{slugFinal || "..."}. No se puede cambiar después.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-sm font-bold">Color</p>
        <SelectorColor valor={color} alCambiar={establecerColor} />
      </div>

      {mutacion.isError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {mensajeError(mutacion.error)}
        </p>
      )}

      <button
        type="submit"
        disabled={!valido || mutacion.isPending}
        className={`${claseBotonPrincipal} mt-4`}
      >
        {mutacion.isPending ? "Creando…" : "Crear sección"}
      </button>
    </form>
  )
}

function FilaSeccion({ categoria }: { categoria: Categoria }) {
  const clienteConsulta = useQueryClient()
  const [nombre, establecerNombre] = useState(categoria.name)
  const [color, establecerColor] = useState<ColorCategoria>(categoria.color)
  const [orden, establecerOrden] = useState(String(categoria.sortOrder))

  function refrescar() {
    void clienteConsulta.invalidateQueries({ queryKey: ["categories"] })
  }

  const guardar = useMutation({
    mutationFn: () =>
      actualizarCategoria(categoria.slug, {
        name: nombre.trim(),
        color,
        sortOrder: Number.parseInt(orden, 10) || 0,
      }),
    onSuccess: refrescar,
  })
  const quitar = useMutation({
    mutationFn: () => borrarCategoria(categoria.slug),
    onSuccess: refrescar,
  })

  const error = guardar.error ?? quitar.error
  const ocupado = guardar.isPending || quitar.isPending

  return (
    <li className="border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-block -skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic ${coloresCategoria[color]}`}
        >
          {nombre.trim() || categoria.name}
        </span>
        <span className="text-xs text-muted-foreground">/categoria/{categoria.slug}</span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_6rem]">
        <div>
          <label htmlFor={`name-${categoria.slug}`} className="mb-1 block text-sm font-bold">
            Nombre
          </label>
          <input
            id={`name-${categoria.slug}`}
            value={nombre}
            maxLength={40}
            onChange={(e) => establecerNombre(e.target.value)}
            className={claseEntrada}
          />
        </div>
        <div>
          <label htmlFor={`order-${categoria.slug}`} className="mb-1 block text-sm font-bold">
            Orden
          </label>
          <input
            id={`order-${categoria.slug}`}
            type="number"
            value={orden}
            onChange={(e) => establecerOrden(e.target.value)}
            className={claseEntrada}
          />
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-sm font-bold">Color</p>
        <SelectorColor valor={color} alCambiar={establecerColor} />
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {mensajeError(error)}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={ocupado || nombre.trim().length === 0}
          onClick={() => guardar.mutate()}
          className={claseBoton}
        >
          {guardar.isPending ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => {
            if (window.confirm(`¿Borrar la sección «${categoria.name}»?`)) quitar.mutate()
          }}
          className={claseBotonPeligro}
        >
          Borrar
        </button>
      </div>
    </li>
  )
}

export default function AdminSecciones() {
  const categorias = useCategorias()
  const ordenSiguiente = (categorias.data?.reduce((maximo, c) => Math.max(maximo, c.sortOrder), 0) ?? 0) + 1

  return (
    <section aria-label="Secciones">
      <title>Secciones | Administración</title>
      <h1 className="font-display text-4xl font-bold italic uppercase">Secciones</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Las secciones aparecen en el menú de la web, ordenadas de menor a mayor «Orden».
      </p>

      <div className="mt-6">
        <SeccionNueva ordenSiguiente={ordenSiguiente} />
      </div>

      {categorias.isPending && <p className="mt-6 text-muted-foreground">Cargando…</p>}
      {categorias.isError && (
        <p role="alert" className="mt-6 text-destructive">
          No se han podido cargar las secciones.
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {categorias.data?.map((c) => (
          <FilaSeccion key={c.slug} categoria={c} />
        ))}
      </ul>
    </section>
  )
}