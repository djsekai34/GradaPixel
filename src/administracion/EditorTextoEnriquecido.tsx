import { useEffect, useRef, type MouseEvent, type ReactNode } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import {
  Bold,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react"
import { claseTextoEnriquecido } from "@/biblioteca/texto-enriquecido"
import { urlExternoSeguro } from "@/biblioteca/url"

// Solo lo que la web sabe mostrar. Los subtítulos, las citas, etc. tienen su propio bloque.
const extensiones = [
  StarterKit.configure({
    heading: false,
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
      HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
    },
  }),
]

function BotonHerramienta({
  etiqueta,
  presionado,
  deshabilitado,
  alPulsar,
  children,
}: {
  etiqueta: string
  presionado?: boolean
  deshabilitado?: boolean
  alPulsar: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      aria-pressed={presionado}
      disabled={deshabilitado}
      // Evita que el editor pierda la selección al pulsar el botón
      onMouseDown={(e: MouseEvent) => e.preventDefault()}
      onClick={alPulsar}
      className={`inline-flex size-9 items-center justify-center border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        presionado ? "border-azul bg-azul/15 text-azul" : "border-border text-foreground hover:border-foreground"
      }`}
    >
      {children}
    </button>
  )
}

function Separador() {
  return <span aria-hidden="true" className="mx-1 h-6 w-px bg-border" />
}

interface Propiedades {
  valor: string // contenido inicial (HTML)
  alCambiar: (html: string) => void
  etiqueta: string
}

export default function EditorTextoEnriquecido({ valor, alCambiar, etiqueta }: Propiedades) {
  const alCambiarRef = useRef(alCambiar)
  useEffect(() => {
    alCambiarRef.current = alCambiar
  }, [alCambiar])

  const editor = useEditor({
    extensions: extensiones,
    content: valor,
    // Necesario para que los botones se marquen cuando el cursor está en negrita, lista, etc.
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: `${claseTextoEnriquecido} min-h-32 px-3 py-2 outline-none`,
        "aria-label": etiqueta,
      },
    },
    onUpdate: ({ editor: ed }) => {
      alCambiarRef.current(ed.isEmpty ? "" : ed.getHTML())
    },
  })

  if (!editor) return null

  function establecerEnlace() {
    if (!editor) return
    const anterior = (editor.getAttributes("link").href as string | undefined) ?? ""
    const entrada = window.prompt("Dirección del enlace (empieza por https://). Déjala vacía para quitarlo.", anterior)
    if (entrada === null) return

    const texto = entrada.trim()
    if (texto === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run()
      return
    }

    const conEsquema = /^(https?:|mailto:)/i.test(texto) ? texto : `https://${texto}`
    const href = /^mailto:[^\s@]+@[^\s@]+$/i.test(conEsquema)
      ? conEsquema
      : urlExternoSeguro(conEsquema.replace(/^http:/i, "https:"))

    if (!href) {
      window.alert("Esa dirección no es válida. Debe empezar por https:// o ser un correo (mailto:).")
      return
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run()
  }

  return (
    <div>
      <div className="border border-border bg-background focus-within:border-azul">
        <div
          role="toolbar"
          aria-label="Formato del texto"
          className="flex flex-wrap items-center gap-1 border-b border-border p-1.5"
        >
          <BotonHerramienta
            etiqueta="Negrita (Ctrl+B)"
            presionado={editor.isActive("bold")}
            alPulsar={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Cursiva (Ctrl+I)"
            presionado={editor.isActive("italic")}
            alPulsar={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Subrayado (Ctrl+U)"
            presionado={editor.isActive("underline")}
            alPulsar={() => editor.chain().focus().toggleUnderline().run()}
          >
            <Underline size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Tachado"
            presionado={editor.isActive("strike")}
            alPulsar={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough size={16} aria-hidden="true" />
          </BotonHerramienta>

          <Separador />

          <BotonHerramienta
            etiqueta="Lista con viñetas"
            presionado={editor.isActive("bulletList")}
            alPulsar={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Lista numerada"
            presionado={editor.isActive("orderedList")}
            alPulsar={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered size={16} aria-hidden="true" />
          </BotonHerramienta>

          <Separador />

          <BotonHerramienta etiqueta="Añadir o editar enlace" presionado={editor.isActive("link")} alPulsar={establecerEnlace}>
            <LinkIcon size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Quitar enlace"
            deshabilitado={!editor.isActive("link")}
            alPulsar={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
          >
            <Unlink size={16} aria-hidden="true" />
          </BotonHerramienta>

          <Separador />

          <BotonHerramienta
            etiqueta="Quitar formato"
            alPulsar={() => editor.chain().focus().unsetAllMarks().run()}
          >
            <RemoveFormatting size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Deshacer (Ctrl+Z)"
            deshabilitado={!editor.can().undo()}
            alPulsar={() => editor.chain().focus().undo().run()}
          >
            <Undo2 size={16} aria-hidden="true" />
          </BotonHerramienta>
          <BotonHerramienta
            etiqueta="Rehacer (Ctrl+Y)"
            deshabilitado={!editor.can().redo()}
            alPulsar={() => editor.chain().focus().redo().run()}
          >
            <Redo2 size={16} aria-hidden="true" />
          </BotonHerramienta>
        </div>

        <EditorContent editor={editor} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Selecciona el texto y pulsa un botón. Intro = párrafo nuevo, Mayús+Intro = salto de línea.
      </p>
    </div>
  )
}
