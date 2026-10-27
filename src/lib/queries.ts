import { useQuery } from "@tanstack/react-query"
import { useLanguage } from "@/components/language/language-context"
import { fetchArticleBySlug, fetchCategories, fetchPublishedArticles } from "@/lib/api"
import { fetchCreditIcons } from "@/lib/credit-icons"
import { fetchArticleTranslation, fetchTranslationSummaries } from "@/lib/translations"

export function useCategories() {
  const { lang } = useLanguage()
  return useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
    staleTime: 5 * 60_000,
    // En inglés, cada sección usa su nombre en inglés (si todavía no lo tiene, el de siempre)
    select: (cats) =>
      lang === "en" ? cats.map((c) => ({ ...c, name: c.nameEn?.trim() || c.name })) : cats,
  })
}

export function useArticles() {
  return useQuery({
    queryKey: ["articles"],
    queryFn: fetchPublishedArticles,
    staleTime: 15_000,
  })
}

export function useArticle(slug: string) {
  return useQuery({
    queryKey: ["article", slug],
    queryFn: () => fetchArticleBySlug(slug),
    enabled: slug.length > 0,
  })
}

// Los iconos propios solo se piden cuando hace falta (un crédito que usa uno)
export function useCreditIcons(enabled = true) {
  return useQuery({
    queryKey: ["credit-icons"],
    queryFn: fetchCreditIcons,
    staleTime: 5 * 60_000,
    enabled,
  })
}

// Títulos y resúmenes en inglés: solo se piden si el visitante ha elegido el inglés
export function useSummaryTranslations() {
  const { lang } = useLanguage()
  return useQuery({
    queryKey: ["translations-summary"],
    queryFn: fetchTranslationSummaries,
    enabled: lang === "en",
    staleTime: 60_000,
  })
}

export function useArticleTranslation(articleId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["article-translation", articleId],
    queryFn: () => fetchArticleTranslation(articleId),
    enabled,
    staleTime: 60_000,
  })
}