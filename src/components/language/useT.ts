import { useCallback } from "react"
import { dictionaries, type Key } from "@/lib/i18n"
import { useLanguage } from "./language-context"

// t("footer.contact") devuelve el texto en el idioma elegido; t("clave", { name: "…" }) rellena los huecos {name}
export function useT() {
  const { lang } = useLanguage()

  return useCallback(
    (key: Key, vars?: Record<string, string>) => {
      let text = dictionaries[lang][key]
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          text = text.split(`{${name}}`).join(value)
        }
      }
      return text
    },
    [lang]
  )
}