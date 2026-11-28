// Acepta enlaces de x.com o twitter.com y los deja en una forma única
const URL_TUIT =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d{5,25})(?:[/?#].*)?$/i

export interface TuitAnalizado {
  user: string
  id: string
  url: string // enlace en su forma canónica
}

export function analizarUrlTuit(entrada: string): TuitAnalizado | null {
  const recortado = entrada.trim()
  if (!recortado) return null

  const conEsquema = /^https?:\/\//i.test(recortado)
    ? recortado.replace(/^http:/i, "https:")
    : `https://${recortado}`

  const m = URL_TUIT.exec(conEsquema)
  if (!m) return null
  return { user: m[1], id: m[2], url: `https://x.com/${m[1]}/status/${m[2]}` }
}