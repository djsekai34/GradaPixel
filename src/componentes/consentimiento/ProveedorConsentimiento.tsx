import { useCallback, useMemo, useState, type ReactNode } from "react"
import { leerConsentimiento, escribirConsentimiento } from "@/biblioteca/consentimiento"
import { ContextoConsentimiento, type Panel } from "./contexto-consentimiento"

export default function ProveedorConsentimiento({ children }: { children: ReactNode }) {
  const [inicial] = useState(leerConsentimiento)
  const [consentimiento, establecerConsentimiento] = useState(inicial)
  const [panel, establecerPanel] = useState<Panel>(inicial ? "closed" : "banner")

  const guardar = useCallback((videos: boolean) => {
    establecerConsentimiento(escribirConsentimiento(videos))
    establecerPanel("closed")
  }, [])

  const valor = useMemo(() => ({ consent: consentimiento, panel, setPanel: establecerPanel, save: guardar }), [consentimiento, panel, guardar])

  return <ContextoConsentimiento.Provider value={valor}>{children}</ContextoConsentimiento.Provider>
}