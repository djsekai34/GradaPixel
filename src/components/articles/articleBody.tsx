import type { ReactNode } from "react"
import LineupBlock from "@/components/lineup/LineupBlock"
import type { ContentBlock } from "@/types/article"
import Credit from "./Credit"
import RichText from "./RichText"
import TableBlock from "./TableBlock"
import TweetEmbed from "./TweetEmbed"
import VideoEmbed from "./videoEmbed"

type LineupItem = Extract<ContentBlock, { type: "lineup" }>

type Item =
  | { kind: "block"; block: ContentBlock; key: number }
  | { kind: "pair"; a: LineupItem; b: LineupItem; key: number }

// Dos alineaciones seguidas se juntan si la primera lo pide. Solo se juntan de dos en dos.
function group(blocks: ContentBlock[]): Item[] {
  const items: Item[] = []
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]
    const next = blocks[i + 1]
    if (block.type === "lineup" && block.pairWithNext === true && next?.type === "lineup") {
      items.push({ kind: "pair", a: block, b: next, key: i })
      i++
    } else {
      items.push({ kind: "block", block, key: i })
    }
  }
  return items
}

function renderBlock(block: ContentBlock, i: number, lang: "es" | "en"): ReactNode {
    switch (block.type) {
    case "paragraph":
      return (
        <p key={i} className="font-serif text-lg leading-8">
          {block.text}
        </p>
      )

    case "richtext":
      return <RichText key={i} html={block.html} />

    case "heading":
      return (
        <h2 key={i} className="pt-4 font-display text-3xl font-bold italic uppercase leading-tight">
          {block.text}
        </h2>
      )

    case "image": {
      const hasCredit = Boolean(block.credit?.trim() || block.creditUrl)
      return (
        <figure key={i} className="my-8">
          <img
            src={block.src}
            alt={block.alt}
            width={1200}
            height={675}
            loading="lazy"
            className="h-auto w-full"
          />
          {(block.caption || hasCredit) && (
            <figcaption className="mt-2 space-y-0.5 text-sm text-muted-foreground">
              {block.caption && <p>{block.caption}</p>}
              {hasCredit && (
                <p>
                  <Credit text={block.credit} url={block.creditUrl} platform={block.creditPlatform} />
                </p>
              )}
            </figcaption>
          )}
        </figure>
      )
    }

    case "video":
      return (
        <figure key={i} className="my-8">
          <VideoEmbed youtubeId={block.youtubeId} title={block.title} />
          {block.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">{block.caption}</figcaption>
          )}
        </figure>
      )

    case "upload-video":
      return (
        <figure key={i} className="my-8">
          <video
            src={block.src}
            controls
            preload="metadata"
            playsInline
            aria-label={block.title}
            className="aspect-video w-full bg-black"
          />
          {block.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">{block.caption}</figcaption>
          )}
        </figure>
      )

    case "quote":
      return (
        <blockquote key={i} className="my-8 border-l-4 border-azul pl-5">
          <p className="font-serif text-2xl italic leading-9">“{block.text}”</p>
          {block.author && (
            <footer className="mt-2 font-display text-lg font-bold uppercase italic text-muted-foreground">
              {block.author}
            </footer>
          )}
        </blockquote>
      )

    case "table":
      return (
        <figure key={i} className="my-8">
          <TableBlock header={block.header} rows={block.rows} caption={block.caption} />
          {block.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">{block.caption}</figcaption>
          )}
        </figure>
      )

    case "tweet":
      return (
        <figure key={i} className="my-8">
          <TweetEmbed url={block.url} />
          {block.caption && (
            <figcaption className="mt-2 text-center text-sm text-muted-foreground">
              {block.caption}
            </figcaption>
          )}
        </figure>
      )

    case "lineup":
      return (
        <figure key={i} className="my-8">
          <LineupBlock lineup={block.lineup} lang={lang} />
        </figure>
      )

    default:
      return null
  }
}

export default function ArticleBody({ blocks, lang = "es" }: { blocks: ContentBlock[],  lang?: "es" | "en"}) {
  return (
    <div className="space-y-6">
      {group(blocks).map((item) =>
        item.kind === "pair" ? (
          // En pantallas grandes, la pareja se ensancha un poco más que el texto para que se lea bien
          <figure key={item.key} className="my-8 lg:-mx-12">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <LineupBlock lineup={item.a.lineup} fill lang={lang} />
              <LineupBlock lineup={item.b.lineup} fill lang={lang} />
            </div>
          </figure>
        ) : (
          renderBlock(item.block, item.key, lang )
        )
      )}
    </div>
  )
}