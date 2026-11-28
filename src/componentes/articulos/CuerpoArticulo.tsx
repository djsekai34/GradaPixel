import type { ReactNode } from "react";
import BloqueAlineacion from "@/componentes/alineacion/BloqueAlineacion";
import type { BloqueContenido } from "@/tipos/articulo";
import Credito from "./Credito";
import TextoEnriquecido from "./TextoEnriquecido";
import BloqueTabla from "./BloqueTabla";
import IncrustacionTuit from "./IncrustacionTuit";
import IncrustacionVideo from "./IncrustacionVideo";
import BloqueParrilla from "@/componentes/parrilla/BloqueParrilla";

type ElementoAlineacion = Extract<BloqueContenido, { type: "lineup" }>;

type Elemento =
  | { kind: "block"; block: BloqueContenido; key: number }
  | { kind: "pair"; a: ElementoAlineacion; b: ElementoAlineacion; key: number };

// Dos alineaciones seguidas se juntan si la primera lo pide. Solo se juntan de dos en dos.
function agrupar(bloques: BloqueContenido[]): Elemento[] {
  const elementos: Elemento[] = [];
  for (let i = 0; i < bloques.length; i++) {
    const bloque = bloques[i];
    const siguiente = bloques[i + 1];
    if (
      bloque.type === "lineup" &&
      bloque.pairWithNext === true &&
      siguiente?.type === "lineup"
    ) {
      elementos.push({ kind: "pair", a: bloque, b: siguiente, key: i });
      i++;
    } else {
      elementos.push({ kind: "block", block: bloque, key: i });
    }
  }
  return elementos;
}

function dibujarBloque(
  bloque: BloqueContenido,
  i: number,
  idioma: "es" | "en",
): ReactNode {
  switch (bloque.type) {
    case "paragraph":
      return (
        <p key={i} className="font-serif text-lg leading-8">
          {bloque.text}
        </p>
      );

    case "richtext":
      return <TextoEnriquecido key={i} html={bloque.html} />;

    case "heading":
      return (
        <h2
          key={i}
          className="pt-4 font-display text-3xl font-bold italic uppercase leading-tight"
        >
          {bloque.text}
        </h2>
      );

    case "image": {
      const tieneCredito = Boolean(bloque.credit?.trim() || bloque.creditUrl);
      return (
        <figure key={i} className="my-8">
          <img
            src={bloque.src}
            alt={bloque.alt}
            width={1200}
            height={675}
            loading="lazy"
            className="h-auto w-full"
          />
          {(bloque.caption || tieneCredito) && (
            <figcaption className="mt-2 space-y-0.5 text-sm text-muted-foreground">
              {bloque.caption && <p>{bloque.caption}</p>}
              {tieneCredito && (
                <p>
                  <Credito
                    texto={bloque.credit}
                    url={bloque.creditUrl}
                    plataforma={bloque.creditPlatform}
                  />
                </p>
              )}
            </figcaption>
          )}
        </figure>
      );
    }

    case "video":
      return (
        <figure key={i} className="my-8">
          <IncrustacionVideo idYoutube={bloque.youtubeId} titulo={bloque.title} />
          {bloque.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">
              {bloque.caption}
            </figcaption>
          )}
        </figure>
      );

    case "upload-video":
      return (
        <figure key={i} className="my-8">
          <video
            src={bloque.src}
            controls
            preload="metadata"
            playsInline
            aria-label={bloque.title}
            className="aspect-video w-full bg-black"
          />
          {bloque.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">
              {bloque.caption}
            </figcaption>
          )}
        </figure>
      );

    case "quote":
      return (
        <blockquote key={i} className="my-8 border-l-4 border-azul pl-5">
          <p className="font-serif text-2xl italic leading-9">“{bloque.text}”</p>
          {bloque.author && (
            <footer className="mt-2 font-display text-lg font-bold uppercase italic text-muted-foreground">
              {bloque.author}
            </footer>
          )}
        </blockquote>
      );

    case "table":
      return (
        <figure key={i} className="my-8">
          <BloqueTabla
            cabecera={bloque.header}
            filas={bloque.rows}
            pie={bloque.caption}
          />
          {bloque.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">
              {bloque.caption}
            </figcaption>
          )}
        </figure>
      );

    case "tweet":
      return (
        <figure key={i} className="my-8">
          <IncrustacionTuit url={bloque.url} />
          {bloque.caption && (
            <figcaption className="mt-2 text-center text-sm text-muted-foreground">
              {bloque.caption}
            </figcaption>
          )}
        </figure>
      );

    case "lineup":
      return (
        <figure key={i} className="my-8">
          <BloqueAlineacion alineacion={bloque.lineup} idioma={idioma} />
        </figure>
      );

    case "grid":
      return (
        <figure key={i} className="my-8">
          <BloqueParrilla parrilla={bloque.grid} idioma={idioma} />
        </figure>
      );

    default:
      return null;
  }
}

export default function CuerpoArticulo({
  bloques,
  idioma = "es",
}: {
  bloques: BloqueContenido[];
  idioma?: "es" | "en";
}) {
  return (
    <div className="space-y-6">
      {agrupar(bloques).map((elemento) =>
        elemento.kind === "pair" ? (
          // En pantallas grandes, la pareja se ensancha un poco más que el texto para que se lea bien
          <figure key={elemento.key} className="my-8 lg:-mx-12">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <BloqueAlineacion alineacion={elemento.a.lineup} anchoCompleto idioma={idioma} />
              <BloqueAlineacion alineacion={elemento.b.lineup} anchoCompleto idioma={idioma} />
            </div>
          </figure>
        ) : (
          dibujarBloque(elemento.block, elemento.key, idioma)
        ),
      )}
    </div>
  );
}
