import { toPng } from "html-to-image"

const isSafari = () => /^((?!chrome|android).)*safari/i.test(navigator.userAgent)

export function fileSafeName(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "alineacion"
  )
}

// Convierte el diseño en una imagen PNG y la descarga
export async function downloadNodeAsPng(
  node: HTMLElement,
  width: number,
  height: number,
  filename: string,
  hd: boolean
): Promise<void> {
  const options = {
    width,
    height,
    pixelRatio: hd ? 2 : 1,
    cacheBust: true,
    // La vista previa está reducida: la imagen final se genera siempre a tamaño completo
    style: { transform: "none", transformOrigin: "top left" },
  }

  // Safari necesita una primera pasada para cargar las fuentes y las fotos
  if (isSafari()) await toPng(node, options).catch(() => undefined)

  const dataUrl = await toPng(node, options)
  const link = document.createElement("a")
  link.download = filename
  link.href = dataUrl
  link.click()
}