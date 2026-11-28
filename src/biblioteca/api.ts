import { supabase } from "@/biblioteca/supabase";
import {
  esColorCategoria,
  type Categoria,
  type ColorCategoria,
} from "@/biblioteca/categorias";
import {
  esEleccionPlataforma,
  type EleccionPlataformaCredito,
} from "@/biblioteca/plataformas-credito";
import { sanearEnriquecido } from "@/biblioteca/texto-enriquecido";
import { urlExternoSeguro, urlSeguro, ID_YOUTUBE } from "@/biblioteca/url";
import type { Articulo, ResumenArticulo, BloqueContenido } from "@/tipos/articulo";
import { normalizarFilas } from "@/biblioteca/tabla";
import { analizarUrlTuit } from "@/biblioteca/tuit";
import { esUuid, normalizarAlineacion } from "@/biblioteca/alineacion";
import { normalizarParrilla } from "@/biblioteca/parrilla"

function db() {
  if (!supabase)
    throw new Error("Supabase no está configurado (revisa .env.local)");
  return supabase;
}

function filas<T>(datos: unknown): T[] {
  return Array.isArray(datos) ? (datos as T[]) : [];
}

export function mensajeError(e: unknown): string {
  if (typeof e === "object" && e !== null) {
    const fallo = e as { code?: string; message?: string };
    if (fallo.code === "23503")
      return "No se puede borrar: todavía hay artículos en esta sección.";
    if (fallo.code === "23505") return "Ya existe uno con esa URL.";
    if (fallo.message) return fallo.message;
  }
  return "Ha ocurrido un error. Inténtalo de nuevo.";
}

// ---------- Secciones ----------

interface FilaCategoria {
  slug: string;
  name: string;
  color: string;
  sort_order: number;
  name_en: string | null;
}

function aCategoria(r: FilaCategoria): Categoria {
  return {
    slug: r.slug,
    name: r.name,
    color: esColorCategoria(r.color) ? r.color : "azul",
    sortOrder: r.sort_order,
    nameEn: r.name_en,
  };
}

export async function obtenerCategorias(): Promise<Categoria[]> {
  const { data: datos, error } = await db()
    .from("categories")
    .select("slug,name,name_en,color,sort_order")
    .order("sort_order")
    .order("name");
  if (error) throw error;
  return filas<FilaCategoria>(datos).map(aCategoria);
}

export async function crearCategoria(entrada: {
  slug: string;
  name: string;
  color: ColorCategoria;
  sortOrder: number;
}): Promise<void> {
  const { error } = await db().from("categories").insert({
    slug: entrada.slug,
    name: entrada.name,
    color: entrada.color,
    sort_order: entrada.sortOrder,
  });
  if (error) throw error;
}

export async function actualizarCategoria(
  slug: string,
  entrada: { name: string; color: ColorCategoria; sortOrder: number },
): Promise<void> {
  const { error } = await db()
    .from("categories")
    .update({
      name: entrada.name,
      color: entrada.color,
      sort_order: entrada.sortOrder,
    })
    .eq("slug", slug);
  if (error) throw error;
}

export async function borrarCategoria(slug: string): Promise<void> {
  const { error } = await db().from("categories").delete().eq("slug", slug);
  if (error) throw error;
}

// ---------- Artículos ----------

const COLUMNAS_RESUMEN =
  "id,slug,title,excerpt,category_slug,author,status,featured,published_at,image_url,image_alt,image_credit,image_credit_url,image_credit_platform,image_focus_x,image_focus_y,feature_image_url,feature_focus_x,feature_focus_y,created_at";

interface FilaResumen {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category_slug: string;
  author: string;
  status: string;
  featured: boolean;
  published_at: string | null;
  image_url: string | null;
  image_alt: string;
  image_credit: string | null;
  image_credit_url: string | null;
  image_credit_platform: string;
  image_focus_x: number;
  image_focus_y: number;
  feature_image_url: string | null;
  feature_focus_x: number | null;
  feature_focus_y: number | null;
  created_at: string;
}

interface FilaArticulo extends FilaResumen {
  content: unknown;
}

function cadenaOpcional(v: unknown): string | undefined {
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

// El contenido viene de la base de datos: se revisa bloque a bloque y se descarta lo que no sea válido
function analizarBloque(bruto: unknown): BloqueContenido | null {
  if (typeof bruto !== "object" || bruto === null) return null;
  const b = bruto as Record<string, unknown>;

  switch (b.type) {
    case "paragraph":
      return typeof b.text === "string"
        ? { type: "paragraph", text: b.text }
        : null;
    case "richtext":
      return typeof b.html === "string"
        ? { type: "richtext", html: sanearEnriquecido(b.html) }
        : null;
    case "heading":
      return typeof b.text === "string"
        ? { type: "heading", text: b.text }
        : null;
    case "quote":
      return typeof b.text === "string"
        ? { type: "quote", text: b.text, author: cadenaOpcional(b.author) }
        : null;
    case "image": {
      const origen = urlSeguro(b.src);
      if (!origen || typeof b.alt !== "string") return null;
      const urlCredito = urlExternoSeguro(b.creditUrl);
      const plataformaCredito: EleccionPlataformaCredito = esEleccionPlataforma(
        b.creditPlatform,
      )
        ? b.creditPlatform
        : "auto";
      return {
        type: "image",
        src: origen,
        alt: b.alt,
        caption: cadenaOpcional(b.caption),
        credit: cadenaOpcional(b.credit),
        ...(urlCredito ? { creditUrl: urlCredito } : {}),
        creditPlatform: plataformaCredito,
      };
    }
    case "video": {
      if (typeof b.youtubeId !== "string" || !ID_YOUTUBE.test(b.youtubeId))
        return null;
      return {
        type: "video",
        youtubeId: b.youtubeId,
        title: cadenaOpcional(b.title) ?? "Vídeo",
        caption: cadenaOpcional(b.caption),
      };
    }
    case "upload-video": {
      const origen = urlSeguro(b.src);
      if (!origen) return null;
      return {
        type: "upload-video",
        src: origen,
        title: cadenaOpcional(b.title) ?? "Vídeo",
        caption: cadenaOpcional(b.caption),
      };
    }
    case "table": {
      if (!Array.isArray(b.rows)) return null;
      const filas = b.rows
        .filter((r): r is unknown[] => Array.isArray(r))
        .map((r) => r.map((c) => (typeof c === "string" ? c : "")));
      if (filas.length === 0) return null;
      return {
        type: "table",
        header: b.header !== false,
        rows: normalizarFilas(filas),
        caption: cadenaOpcional(b.caption),
      };
    }
    case "tweet": {
      const tuit = typeof b.url === "string" ? analizarUrlTuit(b.url) : null;
      return tuit
        ? { type: "tweet", url: tuit.url, caption: cadenaOpcional(b.caption) }
        : null;
    }
        case "lineup": {
      const alineacion = normalizarAlineacion(b.lineup)
      return alineacion
        ? {
            type: "lineup",
            lineup: alineacion,
            ...(esUuid(b.sourceId) ? { sourceId: b.sourceId } : {}),
            ...(b.pairWithNext === true ? { pairWithNext: true } : {}),
          }
        : null
    }
        case "grid": {
      const parrilla = normalizarParrilla(b.grid)
      return parrilla
        ? { type: "grid", grid: parrilla, ...(esUuid(b.sourceId) ? { sourceId: b.sourceId } : {}) }
        : null
    }
    default:
      return null;
  }
}

export function analizarContenido(bruto: unknown): BloqueContenido[] {
  if (!Array.isArray(bruto)) return [];
  return bruto
    .map((elemento) => analizarBloque(elemento))
    .filter((b): b is BloqueContenido => b !== null);
}

// El punto de enfoque de la portada siempre queda entre 0 y 100
function limitarPorcentaje(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50;
}

function porcentajeOpcional(v: unknown): number | null {
  return v === null || v === undefined ? null : limitarPorcentaje(v);
}

function aResumen(r: FilaResumen): ResumenArticulo {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    category: r.category_slug,
    author: r.author,
    status: r.status === "published" ? "published" : "draft",
    featured: r.featured,
    publishedAt: r.published_at,
    createdAt: r.created_at,
    image: urlSeguro(r.image_url),
    imageAlt: r.image_alt,
    imageCredit: r.image_credit,
    imageCreditUrl: urlExternoSeguro(r.image_credit_url),
    imageCreditPlatform: esEleccionPlataforma(r.image_credit_platform)
      ? r.image_credit_platform
      : "auto",
    imageFocusX: limitarPorcentaje(r.image_focus_x),
    imageFocusY: limitarPorcentaje(r.image_focus_y),
    featureImage: urlExternoSeguro(r.feature_image_url),
    featureFocusX: porcentajeOpcional(r.feature_focus_x),
    featureFocusY: porcentajeOpcional(r.feature_focus_y),
  };
}

function aArticulo(r: FilaArticulo): Articulo {
  return { ...aResumen(r), content: analizarContenido(r.content) };
}

// Web pública: solo artículos publicados cuya fecha ya ha llegado
export async function obtenerArticulosPublicados(): Promise<ResumenArticulo[]> {
  const { data: datos, error } = await db()
    .from("articles")
    .select(COLUMNAS_RESUMEN)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false });
  if (error) throw error;
  return filas<FilaResumen>(datos).map(aResumen);
}

// Un artículo por URL. Los borradores y programados solo los devuelve la base de datos si eres admin
export async function obtenerArticuloPorSlug(
  slug: string,
): Promise<Articulo | null> {
  const { data: datos, error } = await db()
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return datos ? aArticulo(datos as unknown as FilaArticulo) : null;
}

// ---------- Panel de administración ----------

export async function comprobarSiEsAdmin(): Promise<boolean> {
  const { data: datos, error } = await db().rpc("is_admin");
  if (error) throw error;
  return datos === true;
}

export async function obtenerArticulosAdmin(): Promise<ResumenArticulo[]> {
  const { data: datos, error } = await db()
    .from("articles")
    .select(COLUMNAS_RESUMEN)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return filas<FilaResumen>(datos).map(aResumen);
}

export async function establecerEstadoArticulo(
  id: string,
  estado: "draft" | "published",
): Promise<void> {
  const { error } = await db().from("articles").update({ status: estado }).eq("id", id);
  if (error) throw error;
}

export async function borrarArticulo(id: string): Promise<void> {
  const { error } = await db().from("articles").delete().eq("id", id);
  if (error) throw error;
}

// Publica ahora un artículo programado o en borrador: el servidor pone la hora actual
export async function publicarAhora(id: string): Promise<void> {
  const { error } = await db()
    .from("articles")
    .update({ status: "published", published_at: null })
    .eq("id", id);
  if (error) throw error;
}

// Quita la programación: el artículo vuelve a borrador
export async function desprogramarArticulo(id: string): Promise<void> {
  const { error } = await db()
    .from("articles")
    .update({ status: "draft", published_at: null })
    .eq("id", id);
  if (error) throw error;
}

// ---------- Editor de artículos ----------

export interface EntradaArticulo {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  status: "draft" | "published";
  // undefined = no tocar la fecha · null = que el servidor ponga la hora actual (o quite la programación) · texto = fecha concreta
  publishedAt?: string | null;
  newsletterAuto?: boolean; // si el aviso por correo debe salir solo al publicarse (undefined = no tocar)
  featured: boolean;
  image: string | null;
  imageAlt: string;
  imageCredit: string | null;
  imageCreditUrl: string | null;
  imageCreditPlatform: EleccionPlataformaCredito;
  imageFocusX: number;
  imageFocusY: number;
  featureImage: string | null;
  featureFocusX: number;
  featureFocusY: number;
  content: BloqueContenido[];
}

export async function obtenerArticuloAdmin(id: string): Promise<Articulo | null> {
  const { data: datos, error } = await db()
    .from("articles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return datos ? aArticulo(datos as unknown as FilaArticulo) : null;
}

export async function guardarArticulo(
  entrada: EntradaArticulo,
  id?: string,
): Promise<{ id: string; slug: string }> {
  const carga = {
    slug: entrada.slug,
    title: entrada.title,
    excerpt: entrada.excerpt,
    category_slug: entrada.category,
    author: entrada.author,
    status: entrada.status,
    ...(entrada.publishedAt !== undefined
      ? { published_at: entrada.publishedAt }
      : {}),
    ...(entrada.newsletterAuto !== undefined
      ? { newsletter_auto: entrada.newsletterAuto }
      : {}),
    featured: entrada.featured,
    image_url: entrada.image,
    image_alt: entrada.imageAlt,
    image_credit: entrada.imageCredit,
    image_credit_url: urlExternoSeguro(entrada.imageCreditUrl),
    image_credit_platform: entrada.imageCreditPlatform,
    image_focus_x: limitarPorcentaje(entrada.imageFocusX),
    image_focus_y: limitarPorcentaje(entrada.imageFocusY),
    feature_image_url: entrada.featureImage
      ? urlExternoSeguro(entrada.featureImage)
      : null,
    feature_focus_x: limitarPorcentaje(entrada.featureFocusX),
    feature_focus_y: limitarPorcentaje(entrada.featureFocusY),
    content: entrada.content,
  };

  let guardado: { id: string; slug: string };

  if (id) {
    const { data: datos, error } = await db()
      .from("articles")
      .update(carga)
      .eq("id", id)
      .select("id,slug")
      .single();
    if (error) throw error;
    guardado = datos as { id: string; slug: string };
  } else {
    const { data: datos, error } = await db()
      .from("articles")
      .insert(carga)
      .select("id,slug")
      .single();
    if (error) throw error;
    guardado = datos as { id: string; slug: string };
  }

  // Solo puede haber un artículo destacado. Si el artículo está programado, el actual
  // sigue destacado hasta que salga el nuevo (la portada enseña el más reciente).
  const sePublicaMasTarde =
    typeof entrada.publishedAt === "string" &&
    Date.parse(entrada.publishedAt) > Date.now();
  if (entrada.featured && !sePublicaMasTarde) {
    const { error } = await db()
      .from("articles")
      .update({ featured: false })
      .eq("featured", true)
      .neq("id", guardado.id);
    if (error) throw error;
  }

  return guardado;
}

const EXT_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
const MAXIMO_IMAGEN_MB = 10;
const MAXIMO_VIDEO_MB = 50;

export async function subirMultimedia(
  archivo: File,
  clase: "image" | "video",
): Promise<string> {
  const ext = EXT_MIME[archivo.type];
  if (!ext || !archivo.type.startsWith(`${clase}/`)) {
    throw new Error(
      clase === "image"
        ? "Formato no permitido. Usa JPG, PNG o WebP."
        : "Formato no permitido. Usa MP4 o WebM.",
    );
  }

  const maximoMb = clase === "image" ? MAXIMO_IMAGEN_MB : MAXIMO_VIDEO_MB;
  if (archivo.size > maximoMb * 1024 * 1024) {
    throw new Error(`El archivo pesa demasiado. El máximo es ${maximoMb} MB.`);
  }

  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const ruta = `${clase}s/${ahora.getFullYear()}/${mes}/${crypto.randomUUID()}.${ext}`;

  const cliente = db();
  const { error } = await cliente.storage.from("media").upload(ruta, archivo, {
    contentType: archivo.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;

  return cliente.storage.from("media").getPublicUrl(ruta).data.publicUrl;
}
