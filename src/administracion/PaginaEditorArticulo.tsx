import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  mensajeError,
  obtenerArticuloAdmin,
  guardarArticulo,
  type EntradaArticulo,
} from "@/biblioteca/api";
import type { Categoria } from "@/biblioteca/categorias";
import type { EleccionPlataformaCredito } from "@/biblioteca/plataformas-credito";
import { obtenerInformacionBoletin, enviarBoletinArticulo } from "@/biblioteca/boletin";
import { useCategorias } from "@/biblioteca/consultas";
import { esSlugValido, convertirEnSlug } from "@/biblioteca/slug";
import { urlExternoSeguro, urlSeguro, ID_YOUTUBE } from "@/biblioteca/url";
import type { Articulo } from "@/tipos/articulo";
import MensajePagina from "@/componentes/estructura/MensajePagina";
import EditorBloque from "./EditorBloque";
import {
  limpiar,
  esTextoVacio,
  bloqueNuevo,
  estaEmparejadoConAnterior,
  conIds,
  type TipoBloque,
  type BloqueEditor,
} from "./bloques"
import SelectorPortada from "./SelectorPortada";
import CamposCredito from "./CamposCredito";
import EditorPortadaDestacado from "./EditorPortadaDestacada";
import SubidaMultimedia from "./SubidaMultimedia";
import EnvioBoletin from "./EnvioBoletin";
import { guardarVistaPrevia } from "./almacen-vista-previa";
import { claseBoton, claseEntrada, claseBotonPrincipal } from "./estilos";
import { analizarUrlTuit } from "@/biblioteca/tuit";
import { traducirArticulo } from "@/biblioteca/traducciones";
import PanelTraduccion from "./PanelTraduccion";
import { alineacionVacia, type DatosAlineacion } from "@/biblioteca/alineacion"
import SelectorAlineacion from "./SelectorAlineacion"
import { parrillaVacia, type DatosParrilla } from "@/biblioteca/parrilla"
import SelectorParrilla from "./SelectorParrilla"

interface EstadoFormulario {
  title: string;
  slug: string;
  slugTouched: boolean;
  excerpt: string;
  category: string;
  author: string;
  status: "draft" | "published";
  publishMode: "now" | "schedule";
  scheduledAt: string; // fecha y hora local, formato del selector (yyyy-MM-ddTHH:mm)
  featured: boolean;
  image: string;
  imageAlt: string;
  imageCredit: string;
  imageCreditUrl: string;
  imageCreditPlatform: EleccionPlataformaCredito;
  imageFocusX: number;
  imageFocusY: number;
  featureImage: string; // foto propia del destacado del inicio (vacío = usar la portada)
  featureFocusX: number;
  featureFocusY: number;
}

const botonesAgregar: { type: TipoBloque; label: string }[] = [
  { type: "richtext", label: "+ Texto" },
  { type: "heading", label: "+ Subtítulo" },
  { type: "image", label: "+ Imagen" },
  { type: "quote", label: "+ Cita" },
  { type: "video", label: "+ Vídeo YouTube" },
  { type: "upload-video", label: "+ Vídeo propio" },
  { type: "table", label: "+ Tabla" },
  { type: "tweet", label: "+ Tuit" },
  { type: "lineup", label: "+ Alineación" },
  { type: "grid", label: "+ Parrilla F1" },
];

const aValorEntrada = (iso: string) =>
  format(new Date(iso), "yyyy-MM-dd'T'HH:mm");

function esFuturo(iso: string | null | undefined): boolean {
  return iso != null && new Date(iso).getTime() > Date.now();
}

// Mañana a las 9:00, hora local
function programacionPredeterminada(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return aValorEntrada(d.toISOString());
}

// Mensaje que se pasa de una pantalla a otra cuando se crea un artículo nuevo
function leerAviso(situacion: unknown): string | null {
  if (
    typeof situacion === "object" &&
    situacion !== null &&
    "notice" in situacion &&
    typeof situacion.notice === "string"
  ) {
    return situacion.notice;
  }
  return null;
}

function obtenerProblemas(
  formulario: EstadoFormulario,
  slug: string,
  bloques: BloqueEditor[],
  programando: boolean,
): string[] {
  const problemas: string[] = [];

  if (!formulario.title.trim()) problemas.push("Escribe un título.");
  if (!esSlugValido(slug)) {
    problemas.push(
      "La dirección (URL) solo puede tener minúsculas, números y guiones, sin acabar en guion.",
    );
  }
  if (!formulario.category) problemas.push("Elige una sección.");

  if (programando) {
    const tiempo = new Date(formulario.scheduledAt).getTime();
    if (!formulario.scheduledAt || Number.isNaN(tiempo)) {
      problemas.push("Elige la fecha y la hora de publicación.");
    } else if (tiempo < Date.now() + 60_000) {
      problemas.push(
        "La fecha de publicación tiene que ser futura (al menos dentro de un minuto).",
      );
    }
  }

  if (formulario.image.trim()) {
    if (!urlSeguro(formulario.image))
      problemas.push(
        "La imagen de portada no es válida: debe empezar por https://.",
      );
    if (!formulario.imageAlt.trim())
      problemas.push("Describe la imagen de portada en su texto alternativo.");
  }
  if (formulario.featureImage.trim() && !urlExternoSeguro(formulario.featureImage)) {
    problemas.push(
      "La imagen del destacado no es válida: debe empezar por https://.",
    );
  }
  if (formulario.imageCreditUrl.trim() && !urlExternoSeguro(formulario.imageCreditUrl)) {
    problemas.push(
      "El enlace del crédito de la portada debe empezar por https://.",
    );
  }

  bloques.forEach((b, i) => {
    const n = i + 1;
    if (b.type === "image") {
      if (!urlSeguro(b.src))
        problemas.push(
          `Bloque ${n}: falta la imagen o su dirección no es válida.`,
        );
      else if (!b.alt.trim()) problemas.push(`Bloque ${n}: describe la imagen.`);
      if (b.creditUrl?.trim() && !urlExternoSeguro(b.creditUrl)) {
        problemas.push(
          `Bloque ${n}: el enlace del crédito debe empezar por https://.`,
        );
      }
    } else if (b.type === "video") {
      if (!ID_YOUTUBE.test(b.youtubeId))
        problemas.push(`Bloque ${n}: el enlace de YouTube no es válido.`);
    } else if (b.type === "upload-video") {
      if (!urlSeguro(b.src)) problemas.push(`Bloque ${n}: sube un vídeo.`);
    } else if (b.type === "tweet") {
      if (!analizarUrlTuit(b.url)) {
        problemas.push(
          `Bloque ${n}: el enlace del tuit no es válido (debe ser como https://x.com/usuario/status/123…).`,
        );
      }
    }
  });

  if (formulario.status === "published" && bloques.length === 0) {
    problemas.push("Un artículo publicado necesita contenido.");
  }

  return problemas;
}

function FormularioEditor({
  articulo,
  categorias,
}: {
  articulo: Articulo | null;
  categorias: Categoria[];
}) {
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const clienteConsulta = useQueryClient();

  // Estado guardado del artículo: borrador, programado (publicado con fecha futura) o ya online
  const programadoGuardado =
    articulo?.status === "published" && esFuturo(articulo.publishedAt);
  const esPublicado = articulo?.status === "published" && !programadoGuardado;

  const [formulario, establecerFormulario] = useState<EstadoFormulario>(() => ({
    title: articulo?.title ?? "",
    slug: articulo?.slug ?? "",
    slugTouched: articulo !== null,
    excerpt: articulo?.excerpt ?? "",
    category: articulo?.category ?? categorias[0]?.slug ?? "",
    author: articulo?.author ?? "Redacción",
    status: articulo?.status ?? "draft",
    publishMode: programadoGuardado ? "schedule" : "now",
    scheduledAt:
      programadoGuardado && articulo?.publishedAt
        ? aValorEntrada(articulo.publishedAt)
        : "",
    featured: articulo?.featured ?? false,
    image: articulo?.image ?? "",
    imageAlt: articulo?.imageAlt ?? "",
    imageCredit: articulo?.imageCredit ?? "",
    imageCreditUrl: articulo?.imageCreditUrl ?? "",
    imageCreditPlatform: articulo?.imageCreditPlatform ?? "auto",
    imageFocusX: articulo?.imageFocusX ?? 50,
    imageFocusY: articulo?.imageFocusY ?? 50,
    featureImage: articulo?.featureImage ?? "",
    // Si el destacado todavía no tenía encuadre propio, parte del de la portada para no cambiar nada
    featureFocusX: articulo?.featureFocusX ?? articulo?.imageFocusX ?? 50,
    featureFocusY: articulo?.featureFocusY ?? articulo?.imageFocusY ?? 50,
  }));
  const [bloques, establecerBloques] = useState<BloqueEditor[]>(() =>
    articulo ? conIds(articulo.content) : [bloqueNuevo("richtext")],
  );
  const [modificado, establecerModificado] = useState(false);
  const [problemas, establecerProblemas] = useState<string[]>([]);
    const [eligiendoAlineacion, establecerEligiendoAlineacion] = useState(false);
      const [eligiendoParrilla, establecerEligiendoParrilla] = useState(false)
  // Bloques achicados (solo en pantalla: no se guardan con el artículo)
  const [achicado, establecerAchicado] = useState<Set<string>>(() => new Set());
  const focoTrasMover = useRef<{ id: string; dir: "up" | "down" } | null>(null);
      // Si no es null, la alineación nueva se coloca justo detrás de ese bloque, al lado de él
  const [alineacionTras, establecerAlineacionTras] = useState<number | null>(null)
  const [aviso, establecerAviso] = useState<string | null>(() =>
    leerAviso(ubicacion.state),
  );

  // Aviso por correo: marcado por defecto solo si el artículo todavía no estaba online.
  // Un artículo que ya estaba publicado no avisa a nadie por una simple edición.
  const [avisarAlPublicar, establecerAvisarAlPublicar] = useState(!esPublicado);

  const informacionBoletin = useQuery({
    queryKey: ["newsletter-info", articulo?.id],
    queryFn: () => obtenerInformacionBoletin(articulo?.id ?? ""),
    enabled: Boolean(articulo),
  });
  const yaEnviado = Boolean(informacionBoletin.data?.sentAt);

  // Aviso automático al llegar la hora de un artículo programado:
  // si no se ha tocado la casilla, vale lo que ya estaba guardado (o «sí» en un artículo nuevo)
  const [eleccionAvisoAuto, establecerEleccionAvisoAuto] = useState<boolean | null>(
    null,
  );
  const avisoAuto = eleccionAvisoAuto ?? informacionBoletin.data?.auto ?? true;

  const programando =
    formulario.status === "published" && !esPublicado && formulario.publishMode === "schedule";

  // La URL de un artículo ya online no se puede cambiar (los votos dependen de ella).
  // Mientras está programado, sí.
  const bloqueado = articulo?.publishedAt != null && !esFuturo(articulo.publishedAt);
  const slugFinal =
    bloqueado && articulo
      ? articulo.slug
      : formulario.slugTouched
        ? formulario.slug
        : convertirEnSlug(formulario.title);
        

  useEffect(() => {
    if (!modificado) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [modificado]);

  function establecerCampo<K extends keyof EstadoFormulario>(key: K, valor: EstadoFormulario[K]) {
    establecerFormulario((f) => ({ ...f, [key]: valor }));
    establecerModificado(true);
  }

  function actualizarBloque(indice: number, bloque: BloqueEditor) {
    establecerBloques((previo) => previo.map((b, i) => (i === indice ? bloque : b)));
    establecerModificado(true);
  }
  function moverBloque(indice: number, sentido: -1 | 1) {
    const id = bloques[indice]?._id;
    if (id) focoTrasMover.current = { id, dir: sentido === -1 ? "up" : "down" };

    establecerBloques((previo) => {
      const objetivo = indice + sentido;
      if (objetivo < 0 || objetivo >= previo.length) return previo;
      const siguiente = [...previo];
      [siguiente[indice], siguiente[objetivo]] = [siguiente[objetivo], siguiente[indice]];
      return siguiente;
    });
    establecerModificado(true);
  }

  function alternarAchicado(id: string) {
    establecerAchicado((previo) => {
      const siguiente = new Set(previo);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  }

  function achicarTodos() {
    establecerAchicado(new Set(bloques.map((b) => b._id)));
  }

  function desplegarTodos() {
    establecerAchicado(new Set());
  }

  // Tras mover un bloque, el foco se queda en su botón de mover para poder seguir pulsando
  useEffect(() => {
    const m = focoTrasMover.current;
    if (!m) return;
    focoTrasMover.current = null;
    const buscar = (dir: string) =>
      document.querySelector<HTMLButtonElement>(`[data-move="${m.id}-${dir}"]`);
    const mismo = buscar(m.dir);
    const objetivo = mismo && !mismo.disabled ? mismo : buscar(m.dir === "up" ? "down" : "up");
    objetivo?.focus();
  }, [bloques]);
  function quitarBloque(indice: number) {
    establecerBloques((previo) => previo.filter((_, i) => i !== indice));
    establecerModificado(true);
  }
   function agregarBloque(tipo: TipoBloque) {
    if (tipo === "lineup") {
      establecerAlineacionTras(null)
      establecerEligiendoAlineacion(true) // primero se elige: una guardada o en blanco
      return
    }

    if (tipo === "grid") {
      establecerEligiendoParrilla(true) // primero se elige: una guardada o en blanco
      return
    }

    establecerBloques((previo) => [...previo, bloqueNuevo(tipo)])
    establecerModificado(true)
  }

  function agregarAlineacion(alineacion: DatosAlineacion | null, idProcedencia: string | null) {
    const bloque: BloqueEditor = {
      _id: crypto.randomUUID(),
      type: "lineup",
      lineup: alineacion ?? alineacionVacia(),
      ...(idProcedencia ? { sourceId: idProcedencia } : {}),
    }

    establecerBloques((previo) => {
      if (alineacionTras === null || alineacionTras < 0 || alineacionTras >= previo.length) {
        return [...previo, bloque]
      }

      const siguiente = [...previo]
      const ancla = siguiente[alineacionTras]
      // La alineación de antes pasa a mostrarse junto a la nueva
      if (ancla.type === "lineup") siguiente[alineacionTras] = { ...ancla, pairWithNext: true }
      siguiente.splice(alineacionTras + 1, 0, bloque)
      return siguiente
    })

    establecerModificado(true)
    establecerEligiendoAlineacion(false)
    establecerAlineacionTras(null)
  }

  function agregarParrilla(parrilla: DatosParrilla | null, idProcedencia: string | null) {
    const bloque: BloqueEditor = {
      _id: crypto.randomUUID(),
      type: "grid",
      grid: parrilla ?? parrillaVacia(),
      ...(idProcedencia ? { sourceId: idProcedencia } : {}),
    }

    establecerBloques((previo) => [...previo, bloque])
    establecerModificado(true)
    establecerEligiendoParrilla(false)
  }

  // Portada: una imagen nueva siempre empieza centrada
  function establecerPortada(url: string, alt?: string) {
    establecerFormulario((f) => ({
      ...f,
      image: url,
      imageAlt: f.imageAlt || alt || "",
      imageFocusX: 50,
      imageFocusY: 50,
    }));
    establecerModificado(true);
  }
  function quitarPortada() {
    establecerFormulario((f) => ({
      ...f,
      image: "",
      imageAlt: "",
      imageCredit: "",
      imageCreditUrl: "",
      imageCreditPlatform: "auto",
      imageFocusX: 50,
      imageFocusY: 50,
    }));
    establecerModificado(true);
  }

  function cambiarModoPublicacion(modo: "now" | "schedule") {
    establecerFormulario((f) => ({
      ...f,
      publishMode: modo,
      scheduledAt:
        modo === "schedule" && !f.scheduledAt
          ? programacionPredeterminada()
          : f.scheduledAt,
    }));
    establecerModificado(true);
  }

  // Qué fecha de publicación se manda al servidor
  function calcularPublicadoEn(): string | null | undefined {
    // Borrador: si estaba programado, se quita la fecha; si no, no se toca
    if (formulario.status === "draft") return programadoGuardado ? null : undefined;
    // Ya está online: se conserva su fecha
    if (esPublicado) return undefined;
    // Programar: la fecha elegida
    if (programando) return new Date(formulario.scheduledAt).toISOString();
    // Publicar ahora: si se publicó alguna vez, se conserva la fecha original;
    // si no, null y el servidor pone la hora actual
    return articulo?.publishedAt && !programadoGuardado ? undefined : null;
  }

  // Si el aviso por correo debe salir solo al publicarse (undefined = no tocar)
  function calcularAutoBoletin(): boolean | undefined {
    if (esPublicado) return undefined;
    return programando ? avisoAuto : false;
  }

  const guardar = useMutation({
    mutationFn: async (entrada: EntradaArticulo) => {
      const guardado = await guardarArticulo(entrada, articulo?.id);

      let resultado: string | null = null;
      if (programando && entrada.publishedAt) {
        const cuando = format(
          new Date(entrada.publishedAt),
          "d 'de' MMMM 'a las' HH:mm",
          { locale: es },
        );
        resultado = avisoAuto
          ? `Guardado. Se publicará el ${cuando}, y el aviso por correo saldrá solo, hasta 5 minutos después.`
          : `Guardado. Se publicará el ${cuando}. El aviso por correo no saldrá solo: podrás enviarlo desde el recuadro «Newsletter» cuando esté online.`;
      } else if (
        entrada.status === "published" &&
        avisarAlPublicar &&
        !yaEnviado
      ) {
        // Al publicar por primera vez, se avisa a los suscriptores.
        // El servidor garantiza que cada artículo se avisa una sola vez.
        try {
          const r = await enviarBoletinArticulo(guardado.id);
          resultado =
            r.sent === 0
              ? "Guardado. Todavía no hay suscriptores confirmados, así que no se ha enviado ningún aviso."
              : `Guardado y aviso enviado a ${r.sent} ${r.sent === 1 ? "suscriptor" : "suscriptores"}${
                  r.failed > 0 ? ` (no se pudo enviar a ${r.failed})` : ""
                }.`;
        } catch (e) {
          const mensaje = e instanceof Error ? e.message : "";
          // Si ya se había avisado, no hay nada que contar
          resultado = mensaje.includes("ya se avisó")
            ? null
            : `Guardado, pero no se ha podido enviar el aviso: ${mensaje || "error desconocido"} Puedes reintentarlo con el botón del recuadro «Newsletter».`;
        }
      }
      // Si el artículo se publica, se actualiza su traducción al inglés (si no ha cambiado, no gasta nada)
      let notaTraduccion: string | null = null;
      if (entrada.status === "published") {
        try {
          const t = await traducirArticulo(guardado.id);
          if (t.status === "translated")
            notaTraduccion = "Traducción al inglés actualizada.";
        } catch (e) {
          notaTraduccion = `La traducción al inglés no se ha podido hacer: ${
            e instanceof Error ? e.message : "error desconocido"
          } Puedes reintentarla desde el recuadro «Versión en inglés».`;
        }
      }
      return {
        saved: guardado,
        result: [resultado, notaTraduccion].filter(Boolean).join(" ") || null,
      };
    },
    onSuccess: ({ saved: guardado, result: resultado }) => {
      establecerModificado(false);
      establecerAviso(resultado);
      void clienteConsulta.invalidateQueries({ queryKey: ["admin-articles"] });
      void clienteConsulta.invalidateQueries({ queryKey: ["admin-article"] });
      void clienteConsulta.invalidateQueries({ queryKey: ["articles"] });
      void clienteConsulta.invalidateQueries({ queryKey: ["article"] });
      void clienteConsulta.invalidateQueries({ queryKey: ["newsletter-info"] });
      void clienteConsulta.invalidateQueries({ queryKey: ["admin-translation"] });
      void clienteConsulta.invalidateQueries({ queryKey: ["article-translation"] });
      void clienteConsulta.invalidateQueries({
        queryKey: ["translations-summary"],
      });
      if (!articulo)
        navegar(`/admin/articulos/${guardado.id}`, {
          replace: true,
          state: { notice: resultado },
        });
    },
  });

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const contenido = bloques.filter((b) => !esTextoVacio(b));
    const encontrado = obtenerProblemas(formulario, slugFinal, contenido, programando);
    establecerProblemas(encontrado);
    if (encontrado.length > 0) {
      // Los bloques con avisos se despliegan, para poder verlos y arreglarlos
      establecerAchicado((previo) => {
        if (previo.size === 0) return previo;
        const siguiente = new Set(previo);
        for (const p of encontrado) {
          const m = /^Bloque (\d+):/.exec(p);
          const id = m ? contenido[Number(m[1]) - 1]?._id : undefined;
          if (id) siguiente.delete(id);
        }
        return siguiente;
      });
      return;
    }

    establecerAviso(null);
    guardar.mutate({
      slug: slugFinal,
      title: formulario.title.trim(),
      excerpt: formulario.excerpt.trim(),
      category: formulario.category,
      author: formulario.author.trim() || "Redacción",
      status: formulario.status,
      publishedAt: calcularPublicadoEn(),
      newsletterAuto: calcularAutoBoletin(),
      featured: formulario.featured,
      image: formulario.image.trim() || null,
      imageAlt: formulario.imageAlt.trim(),
      imageCredit: formulario.imageCredit.trim() || null,
      imageCreditUrl: urlExternoSeguro(formulario.imageCreditUrl),
      imageCreditPlatform: formulario.imageCreditPlatform,
      imageFocusX: formulario.imageFocusX,
      imageFocusY: formulario.imageFocusY,
      featureImage: formulario.featureImage.trim() || null,
      featureFocusX: formulario.featureFocusX,
      featureFocusY: formulario.featureFocusY,
      content: contenido.map(limpiar),
    });
  }

  // Abre la web real con lo que estás escribiendo, sin guardar nada en la base de datos
  function abrirVistaPrevia() {
    const ok = guardarVistaPrevia({
      id: articulo?.id,
      slug: slugFinal || "preview",
      title: formulario.title,
      excerpt: formulario.excerpt,
      category: formulario.category,
      author: formulario.author,
      image: formulario.image,
      imageAlt: formulario.imageAlt,
      imageCredit: formulario.imageCredit,
      imageCreditUrl: formulario.imageCreditUrl,
      imageCreditPlatform: formulario.imageCreditPlatform,
      focusX: formulario.imageFocusX,
      focusY: formulario.imageFocusY,
      blocks: bloques,
    });
    if (!ok) {
      establecerProblemas([
        "No se ha podido preparar la vista previa: el navegador no deja guardar datos.",
      ]);
      return;
    }
    establecerProblemas([]);
    window.open("/vista-previa", "gp-preview")?.focus();
  }

  const vistaPreviaPortada = urlSeguro(formulario.image);

  // Imágenes ya puestas en el artículo, para elegir una como portada o como foto del destacado
  const opcionesImagen: { src: string; alt: string }[] = [];
  for (const b of bloques) {
    if (b.type === "image" && urlSeguro(b.src))
      opcionesImagen.push({ src: b.src, alt: b.alt });
  }

  return (
    <form onSubmit={alEnviar} className="space-y-8">
      <title>{`${articulo ? "Editar" : "Nuevo"} artículo | Administración`}</title>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold italic uppercase">
          {articulo ? "Editar" : "Nuevo"}{" "}
          <span className="text-azul">artículo</span>
        </h1>
        <Link
          to="/admin"
          className="text-sm text-muted-foreground underline hover:text-foreground"
        >
          Volver a la lista
        </Link>
      </div>

      {programadoGuardado && articulo?.publishedAt && (
        <p
          role="status"
          className="border border-azul bg-azul/10 px-4 py-2 text-sm"
        >
          <strong>Programado:</strong> se publicará el{" "}
          {format(
            new Date(articulo.publishedAt),
            "d 'de' MMMM 'de' yyyy 'a las' HH:mm",
            { locale: es },
          )}
          . Hasta entonces, los lectores no lo ven.
        </p>
      )}

      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-bold">
          Título
        </label>
        <input
          id="title"
          value={formulario.title}
          maxLength={200}
          onChange={(e) => establecerCampo("title", e.target.value)}
          className={`${claseEntrada} font-display text-2xl font-bold italic uppercase`}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="category" className="mb-1 block text-sm font-bold">
            Sección
          </label>
          <select
            id="category"
            value={formulario.category}
            onChange={(e) => establecerCampo("category", e.target.value)}
            className={claseEntrada}
          >
            {categorias.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="author" className="mb-1 block text-sm font-bold">
            Autor
          </label>
          <input
            id="author"
            value={formulario.author}
            maxLength={80}
            onChange={(e) => establecerCampo("author", e.target.value)}
            className={claseEntrada}
          />
        </div>

        <div>
          <label htmlFor="slug" className="mb-1 block text-sm font-bold">
            Dirección (URL)
          </label>
          <input
            id="slug"
            value={slugFinal}
            disabled={bloqueado}
            onChange={(e) => {
              establecerFormulario((f) => ({
                ...f,
                slugTouched: true,
                slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
              }));
              establecerModificado(true);
            }}
            onBlur={() => {
              if (!bloqueado)
                establecerFormulario((f) => ({
                  ...f,
                  slugTouched: true,
                  slug: convertirEnSlug(slugFinal),
                }));
            }}
            className={claseEntrada}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {bloqueado
              ? "Este artículo ya se publicó: su dirección no se puede cambiar."
              : `Será /articulo/${slugFinal || "…"}. Cuando se publique, no se podrá cambiar.`}
          </p>
        </div>

        <div className="flex items-end">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={formulario.featured}
              onChange={(e) => establecerCampo("featured", e.target.checked)}
              className="mt-1 size-4 accent-azul"
            />
            <span>
              <span className="block font-bold">Destacado</span>
              <span className="text-muted-foreground">
                Sale en grande en la portada. Solo uno a la vez.
              </span>
            </span>
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="excerpt" className="mb-1 block text-sm font-bold">
          Resumen
        </label>
        <textarea
          id="excerpt"
          rows={3}
          maxLength={500}
          value={formulario.excerpt}
          onChange={(e) => establecerCampo("excerpt", e.target.value)}
          className={claseEntrada}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          {formulario.excerpt.length}/500. Sale bajo el titular, al compartir en redes
          y en el correo de aviso.
        </p>
      </div>

      <fieldset className="space-y-4 border border-border p-4">
        <legend className="px-2 font-display text-xl font-bold italic uppercase">
          Imagen de portada
        </legend>
        <p className="text-sm text-muted-foreground">
          Todas las portadas se muestran con la misma altura. Si tu imagen es
          vertical o más alta, se recorta, y tú eliges qué parte se ve.
        </p>

        {opcionesImagen.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-bold">
              Elegir entre las imágenes de este artículo
            </p>
            <ul className="flex flex-wrap gap-2">
              {opcionesImagen.map((c, i) => (
                <li key={`${i}-${c.src}`}>
                  <button
                    type="button"
                    onClick={() => establecerPortada(c.src, c.alt)}
                    aria-label="Usar esta imagen como portada"
                    aria-pressed={formulario.image === c.src}
                    className={`block border-2 ${
                      formulario.image === c.src
                        ? "border-azul"
                        : "border-border hover:border-foreground"
                    }`}
                  >
                    <img src={c.src} alt="" className="h-20 w-auto" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <SubidaMultimedia clase="image" alSubirArchivo={(url) => establecerPortada(url)} />

        <div>
          <label htmlFor="image" className="mb-1 block text-sm font-bold">
            O pega la dirección de una imagen (https://…)
          </label>
          <input
            id="image"
            value={formulario.image}
            onChange={(e) => establecerCampo("image", e.target.value)}
            className={claseEntrada}
          />
        </div>

        {vistaPreviaPortada && (
          <SelectorPortada
            origen={formulario.image}
            focoX={formulario.imageFocusX}
            focoY={formulario.imageFocusY}
            alCambiar={(x, y) => {
              establecerFormulario((f) => ({ ...f, imageFocusX: x, imageFocusY: y }));
              establecerModificado(true);
            }}
          />
        )}

        <div>
          <label htmlFor="imageAlt" className="mb-1 block text-sm font-bold">
            Descripción de la imagen (obligatoria si hay portada)
          </label>
          <input
            id="imageAlt"
            value={formulario.imageAlt}
            maxLength={200}
            onChange={(e) => establecerCampo("imageAlt", e.target.value)}
            className={claseEntrada}
          />
        </div>

        <CamposCredito
          etiquetaTexto="Crédito de la foto: nombre o usuario (opcional)"
          valor={{
            text: formulario.imageCredit,
            url: formulario.imageCreditUrl,
            platform: formulario.imageCreditPlatform,
          }}
          alCambiar={(v) => {
            establecerFormulario((f) => ({
              ...f,
              imageCredit: v.text,
              imageCreditUrl: v.url,
              imageCreditPlatform: v.platform,
            }));
            establecerModificado(true);
          }}
        />

        {formulario.image && (
          <button type="button" onClick={quitarPortada} className={claseBoton}>
            Quitar portada
          </button>
        )}
      </fieldset>

      <EditorPortadaDestacado
        imagenPortada={formulario.image}
        esDestacado={formulario.featured}
        imagenesArticulo={opcionesImagen}
        valor={{
          image: formulario.featureImage,
          focusX: formulario.featureFocusX,
          focusY: formulario.featureFocusY,
        }}
        alCambiar={(v) => {
          establecerFormulario((f) => ({
            ...f,
            featureImage: v.image,
            featureFocusX: v.focusX,
            featureFocusY: v.focusY,
          }));
          establecerModificado(true);
        }}
      />

      <section aria-label="Contenido">
        <h2 className="font-display text-2xl font-bold italic uppercase">
          Contenido
        </h2>

        {bloques.length === 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            Todavía no hay bloques. Añade el primero con los botones de abajo.
          </p>
        )}

        {bloques.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={achicarTodos}
              disabled={bloques.every((b) => achicado.has(b._id))}
              className={claseBoton}
            >
              Achicar todos
            </button>
            <button
              type="button"
              onClick={desplegarTodos}
              disabled={!bloques.some((b) => achicado.has(b._id))}
              className={claseBoton}
            >
              Desplegar todos
            </button>
            <span className="text-xs text-muted-foreground">
              {bloques.filter((b) => achicado.has(b._id)).length} de {bloques.length} achicados
            </span>
          </div>
        )}

        <ul className="mt-4 space-y-3">
          {bloques.map((b, i) => (
            <EditorBloque
              key={b._id}
              bloque={b}
              indice={i}
              esPrimero={i === 0}
              esUltimo={i === bloques.length - 1}
              achicado={achicado.has(b._id)}
              alAlternarColapso={() => alternarAchicado(b._id)}
              siguienteEsAlineacion={bloques[i + 1]?.type === "lineup"}
              emparejadoConPrevio={estaEmparejadoConAnterior(bloques, i)}
              alAgregarPareja={() => {
                establecerAlineacionTras(i)
                establecerEligiendoAlineacion(true)
              }}
              alCambiar={(nb) => actualizarBloque(i, nb)}
              alMover={(d) => moverBloque(i, d)}
              alQuitar={() => quitarBloque(i)}
            />
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-2">
          {botonesAgregar.map((a) => (
            <button
              key={a.type}
              type="button"
              onClick={() => agregarBloque(a.type)}
              className={claseBoton}
            >
              {a.label}
            </button>
          ))}
        </div>

        <SelectorAlineacion
          abierto={eligiendoAlineacion}
          alCerrar={() => {
            establecerEligiendoAlineacion(false)
            establecerAlineacionTras(null)
          }}
          alElegir={agregarAlineacion}
        />

        <SelectorParrilla abierto={eligiendoParrilla} alCerrar={() => establecerEligiendoParrilla(false)} alElegir={agregarParrilla} />
      </section>

      {articulo && (
        <EnvioBoletin
          idArticulo={articulo.id}
          publicado={esPublicado}
          programadoPara={programadoGuardado ? articulo.publishedAt : null}
          modificado={modificado}
        />
      )}
      {articulo && (
        <PanelTraduccion
          idArticulo={articulo.id}
          publicado={articulo.status === "published"}
          modificado={modificado}
        />
      )}

      <div className="sticky bottom-0 -mx-4 border-t border-border bg-background px-4 py-3">
        {problemas.length > 0 && (
          <ul
            role="alert"
            className="mb-3 list-disc space-y-1 pl-5 text-sm text-destructive"
          >
            {problemas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {guardar.isError && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {mensajeError(guardar.error)}
          </p>
        )}
        {aviso && (
          <p role="status" className="mb-3 text-sm">
            {aviso}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="status" className="text-sm font-bold">
            Estado
          </label>
          <select
            id="status"
            value={formulario.status}
            onChange={(e) =>
              establecerCampo(
                "status",
                e.target.value === "published" ? "published" : "draft",
              )
            }
            className={`${claseEntrada} w-auto`}
          >
            <option value="draft">Borrador</option>
            <option value="published">Publicado</option>
          </select>

          {formulario.status === "published" && !esPublicado && (
            <>
              <label htmlFor="publish-mode" className="text-sm font-bold">
                Cuándo
              </label>
              <select
                id="publish-mode"
                value={formulario.publishMode}
                onChange={(e) =>
                  cambiarModoPublicacion(
                    e.target.value === "schedule" ? "schedule" : "now",
                  )
                }
                className={`${claseEntrada} w-auto`}
              >
                <option value="now">Publicar ahora</option>
                <option value="schedule">Programar…</option>
              </select>

              {formulario.publishMode === "schedule" && (
                <input
                  type="datetime-local"
                  aria-label="Fecha y hora de publicación"
                  value={formulario.scheduledAt}
                  min={aValorEntrada(new Date().toISOString())}
                  onChange={(e) => establecerCampo("scheduledAt", e.target.value)}
                  className={`${claseEntrada} w-auto`}
                />
              )}
            </>
          )}

          {programando && !yaEnviado && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={avisoAuto}
                onChange={(e) => {
                  establecerEleccionAvisoAuto(e.target.checked);
                  establecerModificado(true);
                }}
                className="size-4 accent-azul"
              />
              Avisar a los suscriptores por correo cuando se publique
            </label>
          )}

          {formulario.status === "published" && !yaEnviado && !programando && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={avisarAlPublicar}
                onChange={(e) => establecerAvisarAlPublicar(e.target.checked)}
                className="size-4 accent-azul"
              />
              Avisar a los suscriptores por correo al guardar
            </label>
          )}

          <button
            type="submit"
            disabled={guardar.isPending}
            className={claseBotonPrincipal}
          >
            {guardar.isPending
              ? "Guardando…"
              : programando
                ? "Programar"
                : "Guardar"}
          </button>

          <button type="button" onClick={abrirVistaPrevia} className={claseBoton}>
            Vista previa
          </button>

          {articulo && (
            <Link
              to={`/articulo/${articulo.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={claseBoton}
            >
              Ver
            </Link>
          )}

          <span className="text-sm text-muted-foreground" role="status">
            {guardar.isSuccess && !modificado
              ? "Guardado ✓"
              : modificado
                ? "Cambios sin guardar"
                : ""}
          </span>
        </div>

        {programando && (
          <p className="mt-2 text-xs text-muted-foreground">
            Hora de tu ordenador.{" "}
            {avisoAuto
              ? "El aviso por correo saldrá solo, hasta 5 minutos después de la hora elegida."
              : "El aviso por correo no saldrá solo."}
          </p>
        )}
      </div>
    </form>
  );
}

export default function PaginaEditorArticulo() {
  const { id } = useParams<{ id: string }>();
  const categorias = useCategorias();
  const consultaArticulo = useQuery({
    queryKey: ["admin-article", id],
    queryFn: () => obtenerArticuloAdmin(id ?? ""),
    enabled: Boolean(id),
  });

  if (categorias.isPending || (id && consultaArticulo.isPending)) {
    return <p className="text-muted-foreground">Cargando…</p>;
  }
  if (categorias.isError || consultaArticulo.isError) {
    return (
      <MensajePagina titulo="Algo ha fallado">
        No se ha podido cargar el editor. Vuelve a intentarlo.
      </MensajePagina>
    );
  }
  if (id && !consultaArticulo.data) {
    return (
      <MensajePagina titulo="No encontrado">
        <Link to="/admin" className="underline">
          Volver a la lista
        </Link>
      </MensajePagina>
    );
  }
  if (categorias.data.length === 0) {
    return (
      <MensajePagina titulo="Primero crea una sección">
        <Link to="/admin/secciones" className="underline">
          Ir a Secciones
        </Link>
      </MensajePagina>
    );
  }

  return (
    <FormularioEditor
      key={id ?? "new"}
      articulo={id ? (consultaArticulo.data ?? null) : null}
      categorias={categorias.data}
    />
  );
}
