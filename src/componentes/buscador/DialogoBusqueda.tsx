import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { Command } from "cmdk"
import { motion, useReducedMotion } from "motion/react"
import { format } from "date-fns"
import { enGB, es } from "date-fns/locale"
import { ArrowRight, Search, X } from "lucide-react"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { useT } from "@/componentes/idioma/useT"
import { coloresCategoria, type Categoria } from "@/biblioteca/categorias"
import { useArticulos, useCategorias, useTraduccionesResumen } from "@/biblioteca/consultas"
import { construirIndice, buscarRangos, ejecutarBusqueda } from "@/biblioteca/busqueda"
import { sitio } from "@/biblioteca/sitio"
import type { ResumenArticulo } from "@/tipos/articulo"

const claseTarjeta =
  "group relative flex cursor-pointer items-center gap-3 overflow-hidden border border-transparent p-2 pl-4 text-foreground transition-all data-[selected=true]:translate-x-1 data-[selected=true]:border-azul data-[selected=true]:bg-brand data-[selected=true]:text-white"

const claseGrupo =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:font-display [&_[cmdk-group-heading]]:text-sm [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:italic [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-azul"

function Tecla({ children }: { children: ReactNode }) {
  return <kbd className="border border-border bg-background px-1.5 py-0.5 font-sans text-[0.7rem]">{children}</kbd>
}

// Lo que has escrito se resalta como con un rotulador
function Resaltado({ texto, consulta }: { texto: string; consulta: string }) {
  const rangos = buscarRangos(texto, consulta)
  if (rangos.length === 0) return <>{texto}</>

  const partes: ReactNode[] = []
  let ultimo = 0
  rangos.forEach(([inicio, fin], i) => {
    if (inicio > ultimo) partes.push(texto.slice(ultimo, inicio))
    partes.push(
      <mark key={i} className="bg-cat-motor px-0.5 text-black">
        {texto.slice(inicio, fin)}
      </mark>
    )
    ultimo = fin
  })
  if (ultimo < texto.length) partes.push(texto.slice(ultimo))
  return <>{partes}</>
}

function Miniatura({ articulo, categoria }: { articulo: ResumenArticulo; categoria: Categoria | undefined }) {
  if (articulo.image) {
    return (
      <img
        src={articulo.image}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-14 w-20 shrink-0 object-cover sm:h-16 sm:w-24"
        style={{ objectPosition: `${articulo.imageFocusX}% ${articulo.imageFocusY}%` }}
      />
    )
  }
  const claseChip = categoria ? coloresCategoria[categoria.color] : "bg-muted text-foreground"
  return (
    <span
      aria-hidden="true"
      className={`flex h-14 w-20 shrink-0 items-center justify-center font-display text-3xl font-bold italic sm:h-16 sm:w-24 ${claseChip}`}
    >
      {(categoria?.name ?? "N").charAt(0)}
    </span>
  )
}

function TarjetaArticulo({
  articulo,
  titulo,
  extracto,
  categoria,
  nombreCategoria,
  textoFecha,
  consulta,
  orden,
  alElegir,
}: {
  articulo: ResumenArticulo
  titulo: string
  extracto: string
  categoria: Categoria | undefined
  nombreCategoria: string
  textoFecha: string
  consulta: string
  orden: number
  alElegir: () => void
}) {
  const claseChip = categoria ? coloresCategoria[categoria.color] : "bg-muted text-foreground"

  return (
    <Command.Item
      value={`articulo-${articulo.slug}`}
      onSelect={alElegir}
      className={`${claseTarjeta} motion-safe:animate-search-in`}
      style={{ animationDelay: `${Math.min(orden, 8) * 35}ms` }}
    >
      {/* Raya con el color de la sección */}
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${claseChip}`} />

      <Miniatura articulo={articulo} categoria={categoria} />

      <span className="min-w-0 flex-1">
        <span className="mb-1 flex items-center gap-2">
          <span
            className={`inline-block -skew-x-12 px-2 py-0.5 font-display text-[0.7rem] font-bold uppercase italic leading-none tracking-wide ${claseChip}`}
          >
            {nombreCategoria}
          </span>
          <span className="text-xs opacity-70">{textoFecha}</span>
        </span>
        <span className="block font-display text-lg font-bold italic uppercase leading-tight sm:text-xl">
          <Resaltado texto={titulo} consulta={consulta} />
        </span>
        {extracto && <span className="mt-0.5 line-clamp-1 block text-xs opacity-70">{extracto}</span>}
      </span>

      <ArrowRight
        size={20}
        aria-hidden="true"
        className="mr-1 shrink-0 -translate-x-2 opacity-0 transition-all group-data-[selected=true]:translate-x-0 group-data-[selected=true]:opacity-100"
      />
    </Command.Item>
  )
}

function Paleta({ alTerminar }: { alTerminar: () => void }) {
  const t = useT()
  const { lang: idioma } = useIdioma()
  const navegar = useNavigate()
  const articulos = useArticulos()
  const categorias = useCategorias()
  const traducciones = useTraduccionesResumen()
  const reducirMovimiento = useReducedMotion()
  const [consulta, establecerConsulta] = useState("")

  const localizacionFecha = idioma === "en" ? enGB : es

  // Solo hay traducciones cuando la web está en inglés
  const indice = useMemo(
    () =>
      articulos.data && categorias.data
        ? construirIndice(articulos.data, categorias.data, traducciones.data)
        : null,
    [articulos.data, categorias.data, traducciones.data]
  )

  const q = consulta.trim()
  const buscando = q.length >= 2
  const resultados = indice && buscando ? ejecutarBusqueda(indice, q) : []
  const reciente = (articulos.data ?? []).slice(0, 5)
  const categoriaDe = (slug: string) => categorias.data?.find((c) => c.slug === slug)
  const mostrarSecciones = !buscando || resultados.length === 0

  function go(ruta: string) {
    navegar(ruta)
    alTerminar()
  }

  // En inglés, si el artículo está traducido se enseña su traducción
  function tarjeta(a: ResumenArticulo, orden: number, resaltado: string) {
    const tr = idioma === "en" ? traducciones.data?.get(a.id) : undefined
    const categoria = categoriaDe(a.category)
    return (
      <TarjetaArticulo
        key={a.slug}
        articulo={a}
        titulo={tr?.title || a.title}
        extracto={tr ? tr.excerpt : a.excerpt}
        categoria={categoria}
        nombreCategoria={categoria?.name ?? t("search.newsFallback")}
        textoFecha={format(new Date(a.publishedAt ?? a.createdAt), "d MMM yyyy", { locale: localizacionFecha })}
        consulta={resaltado}
        orden={orden}
        alElegir={() => go(`/articulo/${a.slug}`)}
      />
    )
  }

  const textoConteo =
    resultados.length === 1 ? t("search.resultOne") : t("search.resultMany", { n: String(resultados.length) })

  return (
    <motion.div
      initial={reducirMovimiento ? false : { opacity: 0, y: -18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className="relative"
    >
      {/* Barra con los cinco colores del logo, en movimiento */}
      <div
        aria-hidden="true"
        className="h-1.5 bg-[linear-gradient(90deg,var(--color-cat-lucha),var(--color-cat-futbol),var(--color-cat-baloncesto),var(--color-cat-motor),var(--color-cat-videojuegos),var(--color-cat-lucha))] bg-size-[200%_100%] motion-safe:animate-search-sheen"
      />

      {/* Trama de píxeles, de adorno */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:14px_14px]"
      />

      <Command shouldFilter={false} loop label={t("search.dialog")} className="relative">
        <div className="flex items-center justify-between px-4 pt-3">
          <p className="font-display text-sm font-bold italic uppercase tracking-widest text-azul">
            {t("search.heading", { name: sitio.name })}
          </p>
          <button
            type="button"
            onClick={alTerminar}
            aria-label={t("search.close")}
            className="inline-flex size-9 items-center justify-center border border-border bg-background/60 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-border px-4 pt-1 pb-3">
          <span
            aria-hidden="true"
            className="inline-flex size-11 shrink-0 -skew-x-12 items-center justify-center bg-azul text-white"
          >
            <Search size={22} className="skew-x-12" />
          </span>
          <Command.Input
            value={consulta}
            onValueChange={establecerConsulta}
            placeholder={t("search.placeholder")}
            aria-label={t("search.dialog")}
            className="h-14 w-full bg-transparent font-display text-3xl font-bold italic uppercase text-foreground caret-azul outline-hidden placeholder:text-muted-foreground/60 sm:text-4xl"
          />
        </div>

        <Command.List className="max-h-[min(55vh,26rem)] overflow-y-auto p-2">
          {articulos.isPending && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">{t("search.loading")}</p>
          )}
          {articulos.isError && (
            <p role="alert" className="px-3 py-8 text-center text-sm text-destructive">
              {t("search.loadError")}
            </p>
          )}

          {buscando && (
            <p role="status" className="sr-only">
              {resultados.length === 0 ? t("search.noResultsSr") : textoConteo}
            </p>
          )}

          {buscando && resultados.length > 0 && (
            <Command.Group
              heading={t("search.groupNews", { n: String(resultados.length) })}
              className={claseGrupo}
            >
              {resultados.map((a, i) => tarjeta(a, i, q))}
            </Command.Group>
          )}

          {buscando && resultados.length === 0 && indice && (
            <div className="px-3 py-8 text-center">
              <p className="font-display text-2xl font-bold italic uppercase">
                {t("search.noResultsTitle")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t("search.noResultsText", { q })}</p>
            </div>
          )}

          {!buscando && reciente.length > 0 && (
            <Command.Group heading={t("search.latest")} className={claseGrupo}>
              {reciente.map((a, i) => tarjeta(a, i, ""))}
            </Command.Group>
          )}

          {mostrarSecciones && categorias.data && categorias.data.length > 0 && (
            <Command.Group
              heading={t("search.sections")}
              className={`${claseGrupo} [&_[cmdk-group-items]]:flex [&_[cmdk-group-items]]:flex-wrap [&_[cmdk-group-items]]:gap-2.5 [&_[cmdk-group-items]]:px-3 [&_[cmdk-group-items]]:pb-3`}
            >
              {categorias.data.map((c) => (
                <Command.Item
                  key={c.slug}
                  value={`seccion-${c.slug}`}
                  onSelect={() => go(`/categoria/${c.slug}`)}
                  className={`cursor-pointer -skew-x-12 px-4 py-1.5 font-display text-lg font-bold italic uppercase tracking-wide transition-transform data-[selected=true]:scale-110 data-[selected=true]:ring-2 data-[selected=true]:ring-foreground ${coloresCategoria[c.color]}`}
                >
                  {c.name}
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>

        <div className="hidden items-center gap-4 border-t border-border bg-card/60 px-4 py-2 text-xs text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <Tecla>↑</Tecla>
            <Tecla>↓</Tecla> {t("search.hintMove")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Tecla>{t("search.keyEnter")}</Tecla> {t("search.hintOpen")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Tecla>Esc</Tecla> {t("search.hintClose")}
          </span>
        </div>
      </Command>
    </motion.div>
  )
}

export default function DialogoBusqueda({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)

  // El navegador se encarga de bloquear el resto de la página, mover el foco y cerrar con Esc
  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (abierto && !dialogo.open) dialogo.showModal()
    if (!abierto && dialogo.open) dialogo.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      aria-label={t("search.dialog")}
      onClose={alCerrar}
      onClick={(e) => {
        // Pulsar en el fondo oscuro cierra la búsqueda
        if (e.target === e.currentTarget) alCerrar()
      }}
      className="mx-auto mt-[8vh] mb-auto max-h-[84vh] w-[min(94vw,46rem)] overflow-hidden border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-md"
    >
      {abierto && <Paleta alTerminar={alCerrar} />}
    </dialog>
  )
}