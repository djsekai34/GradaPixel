import { entorno } from "./configuracion.ts"
import { escaparHtml } from "./correo.ts"

// Mismos colores que las etiquetas de sección de la web
const COLORES_CATEGORIA: Record<string, { bg: string; fg: string }> = {
  rojo: { bg: "#dc1c24", fg: "#ffffff" },
  verde: { bg: "#0a9e1f", fg: "#ffffff" },
  naranja: { bg: "#ff7a00", fg: "#ffffff" },
  amarillo: { bg: "#f5d90a", fg: "#000000" },
  morado: { bg: "#5b21e6", fg: "#ffffff" },
  azul: { bg: "#0a84ff", fg: "#ffffff" },
  marino: { bg: "#08245b", fg: "#ffffff" },
}

const FUENTE_TITULAR = "'Arial Narrow',Arial,Helvetica,sans-serif"

function boton(url: string, etiqueta: string): string {
  return `<a href="${escaparHtml(url)}" style="display:inline-block;background:#08245b;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;font-size:16px;">${escaparHtml(etiqueta)}</a>`
}

// Cabecera: una sola imagen con el fondo negro y la franja azul DENTRO de la imagen.
// Así el modo oscuro de Gmail no puede invertir el negro (las imágenes no se invierten).
// Si no hay imagen configurada, se usa una cabecera de texto.
function cabecera(): string {
  const nombre = escaparHtml(entorno.senderName)

  if (entorno.logoUrl.startsWith("https://")) {
    return `<tr><td bgcolor="#000000" style="padding:0;font-size:0;line-height:0;background:#000000;"><img src="${escaparHtml(entorno.logoUrl)}" alt="${nombre}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>`
  }

  return `<tr><td align="center" bgcolor="#000000" style="background:#000000;padding:16px 24px;color:#ffffff;font-size:24px;font-weight:bold;font-style:italic;text-transform:uppercase;letter-spacing:1px;">${nombre}</td></tr>
<tr><td height="4" bgcolor="#08245b" style="background:#08245b;font-size:0;line-height:0;">&nbsp;</td></tr>`
}

function armazon(interior: string, nota: string, preencabezado = ""): string {
  const remitente = escaparHtml(entorno.senderName)
  const direccion = entorno.senderAddress ? ` · ${escaparHtml(entorno.senderAddress)}` : ""
  const oculto = preencabezado
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escaparHtml(preencabezado)}</div>`
    : ""

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#111111;">
${oculto}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;">
${cabecera()}
<tr><td style="padding:24px;font-size:16px;line-height:1.6;">${interior}</td></tr>
<tr><td style="padding:16px 24px;background:#fafafa;font-size:12px;line-height:1.5;color:#666666;">${nota}<br>${remitente}${direccion}</td></tr>
</table></td></tr></table></body></html>`
}

// ---------- Piezas comunes: todos los correos comparten este estilo ----------

// Titular grande en cursiva y mayúsculas, con la palabra clave en azul y una raya debajo
function encabezadoPagina(plano: string, acento: string): string {
  return `<h2 style="margin:0;font-family:${FUENTE_TITULAR};font-size:32px;line-height:1.1;font-weight:bold;font-style:italic;text-transform:uppercase;color:#08245b;">${escaparHtml(plano)} <span style="color:#0a84ff;">${escaparHtml(acento)}</span></h2>
<div style="width:56px;height:3px;background:#0a84ff;margin:10px 0 20px;font-size:0;line-height:0;">&nbsp;</div>`
}

// Etiqueta de color (como las de sección de la web)
function claseChip(etiqueta: string, bg: string, fg: string): string {
  return `<p style="margin:0 0 12px;"><span style="display:inline-block;background:${bg};color:${fg};padding:3px 12px;font-size:12px;font-weight:bold;font-style:italic;text-transform:uppercase;letter-spacing:0.5px;">${escaparHtml(etiqueta)}</span></p>`
}

// Tarjeta con borde: imagen opcional, etiqueta opcional, título y contenido
function tarjeta(opc: {
  imageRow?: string
  chipHtml?: string
  title: string
  titleUrl?: string
  body: string
}): string {
  const titulo = opc.titleUrl
    ? `<a href="${escaparHtml(opc.titleUrl)}" style="color:#111111;text-decoration:none;">${escaparHtml(opc.title)}</a>`
    : escaparHtml(opc.title)

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e4e4e7;">
${opc.imageRow ?? ""}
<tr><td style="padding:20px;">
${opc.chipHtml ?? ""}<h1 style="margin:0 0 12px;font-family:${FUENTE_TITULAR};font-size:28px;line-height:1.15;font-weight:bold;font-style:italic;text-transform:uppercase;color:#111111;">${titulo}</h1>
${opc.body}
</td></tr>
</table>`
}

const parrafo = (texto: string) =>
  `<p style="margin:0 0 20px;color:#444444;">${escaparHtml(texto)}</p>`

const filaBoton = (url: string, etiqueta: string) => `<p style="margin:0;">${boton(url, etiqueta)}</p>`

const notaPequena = (texto: string) =>
  `<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#666666;">${escaparHtml(texto)}</p>`

// Aviso destacado (recuadro azul claro con raya a la izquierda). Solo recibe texto fijo nuestro.
const cajaAviso = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr><td bgcolor="#eef6ff" style="background:#eef6ff;border-left:4px solid #0a84ff;padding:12px 16px;font-size:14px;line-height:1.5;color:#111111;">${html}</td></tr></table>`

// ---------- Correos ----------

export function confirmarCorreo(urlConfirmacion: string) {
  const nombre = entorno.senderName
  const interior =
    encabezadoPagina("Confirma tu", "suscripción") +
    tarjeta({
      chipHtml: claseChip("Newsletter", "#08245b", "#ffffff"),
      title: "Un último paso",
      body:
        parrafo(
          `Has pedido recibir por correo los avisos de nuevos artículos de ${nombre}. Confirma que este es tu correo para empezar a recibirlos.`
        ) +
        cajaAviso(
          "<strong>Importante:</strong> al pulsar el botón se abrirá nuestra web. Allí tendrás que pulsar <strong>«Confirmar mi suscripción»</strong> una vez más para terminar."
        ) +
        filaBoton(urlConfirmacion, "Confirmar suscripción") +
        notaPequena("Si no has sido tú, ignora este mensaje: no recibirás nada. El enlace caduca en 7 días."),
    })

  return {
    subject: `Confirma tu suscripción a ${nombre}`,
    html: armazon(
      interior,
      "Has recibido este correo porque alguien ha solicitado la suscripción con esta dirección.",
      "Un último paso: abre la web y pulsa «Confirmar mi suscripción»."
    ),
    text: `CONFIRMA TU SUSCRIPCIÓN\n\nHas pedido recibir por correo los avisos de nuevos artículos de ${nombre}.\n\nIMPORTANTE: al abrir este enlace se abrirá nuestra web. Allí tendrás que pulsar «Confirmar mi suscripción» una vez más para terminar:\n${urlConfirmacion}\n\nSi no has sido tú, ignora este mensaje: no recibirás nada. El enlace caduca en 7 días.`,
  }
}

export function correoEnlaceBaja(urlBaja: string) {
  const nombre = entorno.senderName
  const interior =
    encabezadoPagina("Darte de", "baja") +
    tarjeta({
      chipHtml: claseChip("Newsletter", "#08245b", "#ffffff"),
      title: "Sentimos que te vayas",
      body:
        parrafo(`Has pedido dejar de recibir los avisos de ${nombre}.`) +
        cajaAviso(
          "<strong>Importante:</strong> al pulsar el botón se abrirá nuestra web. Allí tendrás que pulsar <strong>«Darme de baja»</strong> una vez más para terminar."
        ) +
        filaBoton(urlBaja, "Darme de baja") +
        notaPequena("Si no has sido tú, ignora este mensaje y seguirás suscrito."),
    })

  return {
    subject: `Darte de baja de la newsletter de ${nombre}`,
    html: armazon(
      interior,
      "Has recibido este correo porque alguien ha solicitado la baja con esta dirección.",
      "Abre la web y pulsa «Darme de baja» para terminar."
    ),
    text: `DARTE DE BAJA\n\nHas pedido dejar de recibir los avisos de ${nombre}.\n\nIMPORTANTE: al abrir este enlace se abrirá nuestra web. Allí tendrás que pulsar «Darme de baja» una vez más para terminar:\n${urlBaja}\n\nSi no has sido tú, ignora este mensaje y seguirás suscrito.`,
  }
}

export function correoArticulo(a: {
  title: string
  excerpt: string
  imageUrl: string | null
  articleUrl: string
  unsubUrl: string
  category: { name: string; color: string } | null
}) {
  const nombre = entorno.senderName

  const filaImagen = a.imageUrl
    ? `<tr><td style="padding:0;"><a href="${escaparHtml(a.articleUrl)}"><img src="${escaparHtml(a.imageUrl)}" alt="" width="550" style="display:block;width:100%;height:auto;border:0;"></a></td></tr>`
    : ""

  const colores = a.category ? (COLORES_CATEGORIA[a.category.color] ?? COLORES_CATEGORIA.azul) : null
  const htmlEtiqueta = a.category && colores ? claseChip(a.category.name, colores.bg, colores.fg) : ""

  const interior =
    encabezadoPagina("Nuevo", "artículo") +
    tarjeta({
      imageRow: filaImagen,
      chipHtml: htmlEtiqueta,
      title: a.title,
      titleUrl: a.articleUrl,
      body: (a.excerpt ? parrafo(a.excerpt) : "") + filaBoton(a.articleUrl, "Leer el artículo"),
    })

  return {
    subject: `Nuevo artículo en ${nombre}: ${a.title}`.slice(0, 150),
    html: armazon(
      interior,
      `Recibes este correo porque te suscribiste a los avisos de ${escaparHtml(nombre)}. <a href="${escaparHtml(a.unsubUrl)}" style="color:#666666;">Darme de baja</a>`,
      a.excerpt || a.title
    ),
    text: `NUEVO ARTÍCULO${a.category ? ` · ${a.category.name}` : ""}\n\n${a.title}\n\n${a.excerpt ? a.excerpt + "\n\n" : ""}Léelo aquí: ${a.articleUrl}\n\n---\nRecibes este correo porque te suscribiste a los avisos de ${nombre}.\nDarte de baja: ${a.unsubUrl}`,
  }
}
