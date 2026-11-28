import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  borrarArticulo,
  mensajeError,
  obtenerArticulosAdmin,
  publicarAhora,
  establecerEstadoArticulo,
  desprogramarArticulo,
} from "@/biblioteca/api"
import { useCategorias } from "@/biblioteca/consultas"
import {
  obtenerEstadoTraduccion,
  traducirArticulo,
  type EstadoTraduccion,
} from "@/biblioteca/traducciones"
import type { ResumenArticulo } from "@/tipos/articulo"
import { claseBoton, claseBotonPeligro, claseEntrada, claseBotonPrincipal } from "./estilos"

type Estado = "draft" | "scheduled" | "live"
type Tr = "translated" | "outdated" | "missing" | "draft"
type Filtro = "all" | "missing" | "outdated" | "translated"

// Un artículo publicado con la fecha en el futuro está «programado»
function estadoDe(a: ResumenArticulo, ahora: number): Estado {
  if (a.status === "draft") return "draft"
  return a.publishedAt && new Date(a.publishedAt).getTime() > ahora ? "scheduled" : "live"
}

function traduccionDe(
  situacion: Estado,
  estado: EstadoTraduccion | undefined
): Tr {
  if (!estado) return situacion === "draft" ? "draft" : "missing"
  return estado.outdated ? "outdated" : "translated"
}

const insignia: Record<Estado, { label: string; className: string }> = {
  draft: { label: "Borrador", className: "bg-muted text-foreground" },
  scheduled: { label: "Programado", className: "bg-azul text-white" },
  live: { label: "Publicado", className: "bg-cat-futbol text-white" },
}

const insigniaTraduccion: Record<Tr, { label: string; className: string }> = {
  translated: { label: "EN · Traducido", className: "bg-cat-futbol text-white" },
  outdated: { label: "EN · Desactualizado", className: "bg-cat-baloncesto text-black" },
  missing: { label: "EN · Sin traducir", className: "bg-cat-lucha text-white" },
  draft: { label: "EN · Sin traducir", className: "bg-muted text-foreground" },
}

// La hora actual, que se actualiza sola: así un artículo programado pasa a «Publicado» al llegar su hora
function useAhora(cadaMs: number): number {
  const [ahora, establecerAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => establecerAhora(Date.now()), cadaMs)
    return () => window.clearInterval(id)
  }, [cadaMs])
  return ahora
}

interface Masivo {
  done: number
  total: number
  failed: number
  running: boolean
  message: string | null
}

export default function AdminArticulos() {
  const clienteConsulta = useQueryClient()
  const articulos = useQuery({ queryKey: ["admin-articles"], queryFn: obtenerArticulosAdmin })
  const estados = useQuery({ queryKey: ["translation-status"], queryFn: obtenerEstadoTraduccion })
  const categorias = useCategorias()
  const ahora = useAhora(30_000)
  
  function tiempoOrden(a: ResumenArticulo): number {
  const t = Date.parse(a.publishedAt ?? a.createdAt)
  return Number.isFinite(t) ? t : 0
}

  const [filtro, establecerFiltro] = useState<Filtro>("all")
  const [masivo, establecerMasivo] = useState<Masivo | null>(null)

  function refrescar() {
    void clienteConsulta.invalidateQueries({ queryKey: ["admin-articles"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["admin-article"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["articles"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["article"] })
  }

  function refrescarTraducciones() {
    void clienteConsulta.invalidateQueries({ queryKey: ["translation-status"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["admin-translation"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["translations-summary"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["article-translation"] })
    void clienteConsulta.invalidateQueries({ queryKey: ["translation-usage"] })
  }

  const mutacionEstado = useMutation({
    mutationFn: ({ id, status: estado }: { id: string; status: "draft" | "published" }) =>
      establecerEstadoArticulo(id, estado),
    onSuccess: refrescar,
  })
  const mutacionPublicarAhora = useMutation({ mutationFn: (id: string) => publicarAhora(id), onSuccess: refrescar })
  const mutacionDesprogramacion = useMutation({
    mutationFn: (id: string) => desprogramarArticulo(id),
    onSuccess: refrescar,
  })
  const mutacionBorrado = useMutation({
    mutationFn: (id: string) => borrarArticulo(id),
    onSuccess: refrescar,
  })
  const traducirUno = useMutation({
    mutationFn: (id: string) => traducirArticulo(id),
    onSettled: refrescarTraducciones,
  })

  const ocupado =
    mutacionEstado.isPending ||
    mutacionPublicarAhora.isPending ||
    mutacionDesprogramacion.isPending ||
    mutacionBorrado.isPending
  const error =
    mutacionEstado.error ?? mutacionPublicarAhora.error ?? mutacionDesprogramacion.error ?? mutacionBorrado.error
  const nombreCategoria = (slug: string) => categorias.data?.find((c) => c.slug === slug)?.name ?? slug

  const todos = [...(articulos.data ?? [])].sort(
    (a, b) => tiempoOrden(b) - tiempoOrden(a) || Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )
    const conEstado = todos.map((a) => {
    const situacion = estadoDe(a, ahora)
    return { a, state: situacion, tr: traduccionDe(situacion, estados.data?.get(a.id)) }
  })

  // Recuentos: los borradores no cuentan, porque se traducen al publicar
  const conteos = { live: 0, scheduled: 0, draft: 0, translated: 0, outdated: 0, missing: 0 }
  for (const { state: situacion, tr } of conEstado) {
    conteos[situacion]++
    if (situacion !== "draft") {
      if (tr === "translated") conteos.translated++
      else if (tr === "outdated") conteos.outdated++
      else conteos.missing++
    }
  }

  const pendiente = conEstado.filter(({ state: situacion, tr }) => situacion !== "draft" && (tr === "missing" || tr === "outdated"))

  const visible = conEstado.filter(({ tr, state: situacion }) => {
    if (filtro === "all") return true
    if (situacion === "draft" && tr === "draft") return false
    if (filtro === "missing") return tr === "missing"
    if (filtro === "outdated") return tr === "outdated"
    return tr === "translated"
  })

  async function traducirTodos() {
    const objetivos = pendiente.map((p) => p.a)
    if (objetivos.length === 0) return
    if (
      !window.confirm(
        `Se van a traducir ${objetivos.length} ${objetivos.length === 1 ? "artículo" : "artículos"} una sola vez. ` +
          "Cada uno gasta caracteres de tu cuota mensual de DeepL. ¿Continuar?"
      )
    ) {
      return
    }

    let fallido = 0
    establecerMasivo({ done: 0, total: objetivos.length, failed: 0, running: true, message: null })

    for (let i = 0; i < objetivos.length; i++) {
      try {
        await traducirArticulo(objetivos[i].id)
      } catch (e) {
        fallido++
        const mensaje = e instanceof Error ? e.message : ""
        // Si se agota la cuota, no tiene sentido seguir
        if (/cuota/i.test(mensaje)) {
          establecerMasivo({ done: i, total: objetivos.length, failed: fallido, running: false, message: mensaje })
          refrescarTraducciones()
          return
        }
      }
      establecerMasivo({ done: i + 1, total: objetivos.length, failed: fallido, running: true, message: null })
    }

    establecerMasivo({ done: objetivos.length, total: objetivos.length, failed: fallido, running: false, message: null })
    refrescarTraducciones()
  }

  return (
    <section aria-label="Artículos">
      <title>Artículos | Administración</title>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold italic uppercase">Artículos</h1>
        <Link to="/admin/articulos/nuevo" className={claseBotonPrincipal}>
          Nuevo artículo
        </Link>
      </div>

      {todos.length > 0 && (
        <div className="mt-3 space-y-1 text-sm text-muted-foreground">
          <p>
            {conteos.live} {conteos.live === 1 ? "publicado" : "publicados"} · {conteos.scheduled}{" "}
            {conteos.scheduled === 1 ? "programado" : "programados"} · {conteos.draft}{" "}
            {conteos.draft === 1 ? "borrador" : "borradores"}
          </p>
          {estados.isSuccess && (
            <p>
              Traducción al inglés: {conteos.translated} {conteos.translated === 1 ? "traducido" : "traducidos"} ·{" "}
              {conteos.outdated} {conteos.outdated === 1 ? "desactualizado" : "desactualizados"} ·{" "}
              {conteos.missing} sin traducir
            </p>
          )}
          {estados.isError && (
            <p role="alert" className="text-destructive">
              No se ha podido cargar el estado de las traducciones. ¿Has ejecutado el SQL de las traducciones?
            </p>
          )}
        </div>
      )}

      {estados.isSuccess && todos.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label htmlFor="tr-filter" className="text-sm font-bold">
            Ver
          </label>
          <select
            id="tr-filter"
            value={filtro}
            onChange={(e) => establecerFiltro(e.target.value as Filtro)}
            className={`${claseEntrada} w-auto`}
          >
            <option value="all">Todos los artículos</option>
            <option value="missing">Sin traducir</option>
            <option value="outdated">Desactualizados</option>
            <option value="translated">Traducidos</option>
          </select>

          {pendiente.length > 0 && (
            <button
              type="button"
              disabled={masivo?.running === true || traducirUno.isPending}
              onClick={() => void traducirTodos()}
              className={claseBoton}
            >
              {masivo?.running ? "Traduciendo…" : `Traducir los que faltan (${pendiente.length})`}
            </button>
          )}
        </div>
      )}

      {masivo && (
        <p role="status" className="mt-3 text-sm">
          {masivo.running
            ? `Traduciendo: ${masivo.done} de ${masivo.total}…`
            : masivo.message
              ? `${masivo.message} Se han traducido ${masivo.done} de ${masivo.total}.`
              : `Terminado: ${masivo.done - masivo.failed} traducidos${
                  masivo.failed > 0 ? ` y ${masivo.failed} con error (puedes reintentarlos desde su fila)` : ""
                }.`}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {mensajeError(error)}
        </p>
      )}
      {traducirUno.isError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {traducirUno.error instanceof Error ? traducirUno.error.message : "No se ha podido traducir."}
        </p>
      )}

      {articulos.isPending && <p className="mt-6 text-muted-foreground">Cargando…</p>}
      {articulos.isError && (
        <p role="alert" className="mt-6 text-destructive">
          No se han podido cargar los artículos.
        </p>
      )}

      {articulos.data && articulos.data.length === 0 && (
        <p className="mt-6 font-serif text-muted-foreground">
          Todavía no hay artículos. Pulsa «Nuevo artículo» para escribir el primero.
        </p>
      )}
      {articulos.data && articulos.data.length > 0 && visible.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">No hay ningún artículo con ese filtro.</p>
      )}

      <ul className="mt-6 space-y-3">
        {visible.map(({ a, state: situacion, tr }) => {
          const fecha = new Date(a.publishedAt ?? a.createdAt)
          const traduciendo = traducirUno.isPending && traducirUno.variables === a.id

          return (
            <li
              key={a.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-3 border border-border bg-card p-4"
            >
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-display text-2xl font-bold italic uppercase leading-tight">
                  {a.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {nombreCategoria(a.category)} ·{" "}
                  {situacion === "scheduled" ? "Se publica el " : ""}
                  {format(fecha, "d MMM yyyy, HH:mm", { locale: es })}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`-skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic ${insignia[situacion].className}`}
                >
                  {insignia[situacion].label}
                </span>
                {estados.isSuccess && (
                  <span
                    title={
                      tr === "draft"
                        ? "Los borradores se traducen al publicarlos."
                        : tr === "outdated"
                          ? "Se ha editado el artículo después de traducirlo."
                          : undefined
                    }
                    className={`-skew-x-12 px-3 py-0.5 font-display text-sm font-bold uppercase italic ${insigniaTraduccion[tr].className}`}
                  >
                    {insigniaTraduccion[tr].label}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Link to={`/admin/articulos/${a.id}`} className={claseBoton}>
                  Editar
                </Link>
                <Link to={`/articulo/${a.slug}`} className={claseBoton}>
                  Ver
                </Link>

                {situacion !== "draft" && (tr === "missing" || tr === "outdated") && (
                  <button
                    type="button"
                    disabled={traducirUno.isPending || masivo?.running === true}
                    onClick={() => traducirUno.mutate(a.id)}
                    className={claseBoton}
                  >
                    {traduciendo ? "Traduciendo…" : "Traducir"}
                  </button>
                )}

                {situacion === "draft" && (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => mutacionEstado.mutate({ id: a.id, status: "published" })}
                    className={claseBoton}
                  >
                    Publicar
                  </button>
                )}

                {situacion === "scheduled" && (
                  <>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => mutacionPublicarAhora.mutate(a.id)}
                      className={claseBoton}
                    >
                      Publicar ahora
                    </button>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => mutacionDesprogramacion.mutate(a.id)}
                      className={claseBoton}
                    >
                      Quitar programación
                    </button>
                  </>
                )}

                {situacion === "live" && (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => mutacionEstado.mutate({ id: a.id, status: "draft" })}
                    className={claseBoton}
                  >
                    Despublicar
                  </button>
                )}

                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => {
                    if (window.confirm(`¿Borrar «${a.title}»? No se puede deshacer.`)) {
                      mutacionBorrado.mutate(a.id)
                    }
                  }}
                  className={claseBotonPeligro}
                >
                  Borrar
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}