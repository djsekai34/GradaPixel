export function convertirEnSlug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "")
}

export function esSlugValido(slug: string): boolean {
  return slug.length > 0 && slug.length <= 120 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
}