import { toPng } from "html-to-image"

const esSafari = () => /^((?!chrome|android).)*safari/i.test(navigator.userAgent)

export function nombreSeguroArchivo(texto: string): string {
  return (
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "alineacion"
  )
}

// Convierte el diseño en una imagen PNG y la descarga
export async function descargarNodoComoPng(
  nodo: HTMLElement,
  ancho: number,
  alto: number,
  nombreDeArchivo: string,
  hd: boolean
): Promise<void> {
  const opciones = {
    width: ancho,
    height: alto,
    pixelRatio: hd ? 2 : 1,
    cacheBust: true,
    // La vista previa está reducida: la imagen final se genera siempre a tamaño completo
    style: { transform: "none", transformOrigin: "top left" },
  }

  // Safari necesita una primera pasada para cargar las fuentes y las fotos
  if (esSafari()) await toPng(nodo, opciones).catch(() => undefined)

  const urlDatos = await toPng(nodo, opciones)
  const enlace = document.createElement("a")
  enlace.download = nombreDeArchivo
  enlace.href = urlDatos
  enlace.click()
}