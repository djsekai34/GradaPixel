// Intermediario de envío: recibe un correo ya preparado y lo envía con la cuenta de Gmail.
// Solo acepta peticiones que lleven la clave secreta compartida con las funciones de Supabase.

import nodemailer from "nodemailer"
import { timingSafeEqual } from "node:crypto"

const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const CABECERAS_PERMITIDAS = new Set(["List-Unsubscribe", "List-Unsubscribe-Post"])

function igualSeguro(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

// Texto de una sola línea (sin saltos: evita colar cabeceras falsas)
function unaLinea(valor, maximo) {
  return typeof valor === "string" && valor.length > 0 && valor.length <= maximo && !/[\r\n]/.test(valor)
}

let transportador
function obtenerTransportador() {
  if (!transportador) {
    transportador = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    })
  }
  return transportador
}

export default async function manejador(peticion, resp) {
  if (peticion.method !== "POST") {
    resp.status(405).json({ error: "Método no permitido" })
    return
  }

  const secreto = process.env.RELAY_SECRET
  const recibido = peticion.headers["x-relay-secret"]
  if (!secreto || typeof recibido !== "string" || !igualSeguro(recibido, secreto)) {
    resp.status(401).json({ error: "No autorizado" })
    return
  }

  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.error("Faltan GMAIL_USER o GMAIL_APP_PASSWORD")
    resp.status(500).json({ error: "Envío no configurado" })
    return
  }

  const b = peticion.body && typeof peticion.body === "object" ? peticion.body : {}

  if (!unaLinea(b.to, 254) || !CORREO.test(b.to)) {
    resp.status(400).json({ error: "Destinatario no válido" })
    return
  }
  if (!unaLinea(b.subject, 200)) {
    resp.status(400).json({ error: "Asunto no válido" })
    return
  }
  if (typeof b.html !== "string" || b.html.length === 0 || b.html.length > 200_000) {
    resp.status(400).json({ error: "Contenido no válido" })
    return
  }
  if (typeof b.text !== "string" || b.text.length > 100_000) {
    resp.status(400).json({ error: "Texto no válido" })
    return
  }

  // Solo se admiten las cabeceras de baja
  const cabeceras = {}
  if (b.headers && typeof b.headers === "object") {
    for (const [key, valor] of Object.entries(b.headers)) {
      if (CABECERAS_PERMITIDAS.has(key) && unaLinea(valor, 600)) cabeceras[key] = valor
    }
  }

  try {
    await obtenerTransportador().sendMail({
      from: { name: process.env.SENDER_NAME || "Grada Pixel", address: process.env.GMAIL_USER },
      to: b.to,
      subject: b.subject,
      html: b.html,
      text: b.text,
      ...(process.env.NEWSLETTER_REPLY_TO ? { replyTo: process.env.NEWSLETTER_REPLY_TO } : {}),
      headers: cabeceras,
    })
    resp.status(200).json({ ok: true })
  } catch (e) {
    console.error("No se pudo enviar el correo", e)
    resp.status(502).json({ error: "No se pudo enviar el correo" })
  }
}