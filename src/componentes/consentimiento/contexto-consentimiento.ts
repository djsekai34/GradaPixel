import { createContext, useContext } from "react"
import type { Consentimiento } from "@/biblioteca/consentimiento"

export type Panel = "closed" | "banner" | "settings"

export interface ValorContextoConsentimiento {
  consent: Consentimiento | null // null = todavía no ha decidido
  panel: Panel
  setPanel: (panel: Panel) => void
  save: (videos: boolean) => void
}

export const ContextoConsentimiento = createContext<ValorContextoConsentimiento | null>(null)

export function useConsentimiento(): ValorContextoConsentimiento {
  const ctx = useContext(ContextoConsentimiento)
  if (!ctx) throw new Error("useConsent debe usarse dentro de ConsentProvider")
  return ctx
}