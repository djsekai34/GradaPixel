// Acepta enlaces de x.com o twitter.com y los deja en una forma única
const TWEET_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d{5,25})(?:[/?#].*)?$/i

export interface ParsedTweet {
  user: string
  id: string
  url: string // enlace en su forma canónica
}

export function parseTweetUrl(input: string): ParsedTweet | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed.replace(/^http:/i, "https:")
    : `https://${trimmed}`

  const m = TWEET_URL.exec(withScheme)
  if (!m) return null
  return { user: m[1], id: m[2], url: `https://x.com/${m[1]}/status/${m[2]}` }
}