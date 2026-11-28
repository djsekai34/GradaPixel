import { esHtmlVacio, sanearEnriquecido, textoAHtml } from "@/biblioteca/texto-enriquecido";
import {
  esTablaVacia,
  normalizarFilas,
  recortarFilasVaciasFinales,
} from "@/biblioteca/tabla";
import { analizarUrlTuit } from "@/biblioteca/tuit";
import { urlExternoSeguro } from "@/biblioteca/url";
import type { BloqueContenido } from "@/tipos/articulo";
import {
  alineacionVacia,
  esAlineacionVacia,
  esUuid,
  normalizarAlineacion,
} from "@/biblioteca/alineacion";
import { parrillaVacia, esParrillaVacia, normalizarParrilla } from "@/biblioteca/parrilla"

// En el editor cada bloque lleva un identificador interno, para poder reordenarlos
export type BloqueEditor = BloqueContenido & { _id: string };
export type TipoBloque = BloqueContenido["type"];

export function bloqueNuevo(tipo: TipoBloque): BloqueEditor {
  const idInterno = crypto.randomUUID();
  switch (tipo) {
    case "paragraph":
      return { _id: idInterno, type: tipo, text: "" };
    case "richtext":
      return { _id: idInterno, type: tipo, html: "" };
    case "heading":
      return { _id: idInterno, type: tipo, text: "" };
    case "quote":
      return { _id: idInterno, type: tipo, text: "", author: "" };
    case "image":
      return {
        _id: idInterno,
        type: tipo,
        src: "",
        alt: "",
        caption: "",
        credit: "",
        creditUrl: "",
        creditPlatform: "auto",
      };
    case "video":
      return { _id: idInterno, type: tipo, youtubeId: "", title: "", caption: "" };
    case "upload-video":
      return { _id: idInterno, type: tipo, src: "", title: "", caption: "" };
    case "table":
      return {
        _id: idInterno,
        type: tipo,
        header: true,
        rows: [
          ["", "", ""],
          ["", "", ""],
          ["", "", ""],
        ],
        caption: "",
      };
    case "tweet":
      return { _id: idInterno, type: tipo, url: "", caption: "" };
    case "lineup":
      return { _id: idInterno, type: tipo, lineup: alineacionVacia() };
          case "grid":
      return { _id: idInterno, type: tipo, grid: parrillaVacia() }
  }
}

// Al abrir un artículo, los párrafos antiguos (texto plano) pasan a texto con formato
export function conIds(contenido: BloqueContenido[]): BloqueEditor[] {
  return contenido.map((b): BloqueEditor => {
    if (b.type === "paragraph") {
      return {
        _id: crypto.randomUUID(),
        type: "richtext",
        html: textoAHtml(b.text),
      };
    }
    return { ...b, _id: crypto.randomUUID() };
  });
}

export function esTextoVacio(b: BloqueEditor): boolean {
  if (b.type === "richtext") return esHtmlVacio(b.html);
  if (b.type === "table") return esTablaVacia(b.rows);
  if (b.type === "tweet") return b.url.trim() === "";
  if (b.type === "lineup") return esAlineacionVacia(b.lineup);
    if (b.type === "grid") return esParrillaVacia(b.grid)
  return (
    (b.type === "paragraph" || b.type === "heading" || b.type === "quote") &&
    b.text.trim() === ""
  );
}

// Lo que se guarda en la base de datos: sin el identificador interno y sin campos vacíos
export function limpiar(b: BloqueEditor): BloqueContenido {
  switch (b.type) {
    case "paragraph":
      return { type: "paragraph", text: b.text.trim() };
    case "richtext":
      return { type: "richtext", html: sanearEnriquecido(b.html) };
    case "heading":
      return { type: "heading", text: b.text.trim() };
    case "quote":
      return {
        type: "quote",
        text: b.text.trim(),
        ...(b.author?.trim() ? { author: b.author.trim() } : {}),
      };
    case "image": {
      const urlCredito = urlExternoSeguro(b.creditUrl);
      return {
        type: "image",
        src: b.src.trim(),
        alt: b.alt.trim(),
        ...(b.caption?.trim() ? { caption: b.caption.trim() } : {}),
        ...(b.credit?.trim() ? { credit: b.credit.trim() } : {}),
        ...(urlCredito ? { creditUrl: urlCredito } : {}),
        ...(b.creditPlatform && b.creditPlatform !== "auto"
          ? { creditPlatform: b.creditPlatform }
          : {}),
      };
    }
    case "video":
      return {
        type: "video",
        youtubeId: b.youtubeId.trim(),
        title: b.title.trim() || "Vídeo",
        ...(b.caption?.trim() ? { caption: b.caption.trim() } : {}),
      };
    case "upload-video":
      return {
        type: "upload-video",
        src: b.src.trim(),
        title: b.title.trim() || "Vídeo",
        ...(b.caption?.trim() ? { caption: b.caption.trim() } : {}),
      };
    case "table":
      return {
        type: "table",
        header: b.header,
        rows: recortarFilasVaciasFinales(normalizarFilas(b.rows)),
        ...(b.caption?.trim()
          ? { caption: b.caption.trim().slice(0, 300) }
          : {}),
      };
    case "tweet": {
      const tuit = analizarUrlTuit(b.url);
      return {
        type: "tweet",
        url: tuit ? tuit.url : b.url.trim(),
        ...(b.caption?.trim() ? { caption: b.caption.trim() } : {}),
      };
    }
        case "lineup":
      return {
        type: "lineup",
        lineup: normalizarAlineacion(b.lineup) ?? alineacionVacia(),
        ...(esUuid(b.sourceId) ? { sourceId: b.sourceId } : {}),
        ...(b.pairWithNext ? { pairWithNext: true } : {}),
      }

          case "grid":
      return {
        type: "grid",
        grid: normalizarParrilla(b.grid) ?? parrillaVacia(),
        ...(esUuid(b.sourceId) ? { sourceId: b.sourceId } : {}),
      }
  }
}
// ¿Esta alineación se ve junto a la de arriba? (La de arriba tiene que pedirlo y no ir ya emparejada con otra.)
export function estaEmparejadoConAnterior(bloques: BloqueEditor[], indice: number): boolean {
  const actual = bloques[indice]
  const previo = bloques[indice - 1]
  if (!actual || !previo || actual.type !== "lineup" || previo.type !== "lineup") return false
  return previo.pairWithNext === true && !estaEmparejadoConAnterior(bloques, indice - 1)
}
