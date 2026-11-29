import { useCallback } from "react"
import { diccionarios, type Clave } from "@/biblioteca/diccionario"
import { useIdioma } from "./contexto-idioma"

// t("footer.contact") devuelve el texto en el idioma elegido; t("clave", { name: "…" }) rellena los huecos {name}
export function useT() {
  const { lang: idioma } = useIdioma()

  return useCallback(
    (key: Clave, variables?: Record<string, string>) => {
      let texto = diccionarios[idioma][key]
      if (variables) {
        for (const [nombre, valor] of Object.entries(variables)) {
          texto = texto.split(`{${nombre}}`).join(valor)
        }
      }
      return texto
    },
    [idioma]
  )
}