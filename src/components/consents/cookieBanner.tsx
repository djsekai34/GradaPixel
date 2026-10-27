import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useConsent } from "./consent-context"
import { useT } from "@/components/language/useT"
import Logo from "@/components/layout/logo"

// Los tres botones comparten estilo a propósito: rechazar pesa lo mismo que aceptar
const buttonClass =
  "border border-foreground px-4 py-2 font-display text-base font-bold uppercase italic tracking-wide transition-colors hover:bg-foreground hover:text-background"

function Settings() {
  const t = useT()
  const { consent, save, setPanel } = useConsent()
  // El valor se sigue llamando «videos» por dentro, pero ahora cubre todo el contenido externo
  const [external, setExternal] = useState(consent?.videos ?? false)

  return (
    <>
      <div className="mt-4 space-y-4">
        <div className="border border-border p-4">
          <div className="flex items-start gap-3">
            <input
              id="cookies-necessary"
              type="checkbox"
              checked
              disabled
              className="mt-1 size-4 accent-azul"
            />
            <label htmlFor="cookies-necessary" className="text-sm">
              <span className="block font-bold">{t("cookies.necessaryTitle")}</span>
              <span className="text-muted-foreground">{t("cookies.necessaryText")}</span>
            </label>
          </div>
        </div>

        <div className="border border-border p-4">
          <div className="flex items-start gap-3">
            <input
              id="cookies-external"
              type="checkbox"
              checked={external}
              onChange={(e) => setExternal(e.target.checked)}
              className="mt-1 size-4 accent-azul"
            />
            <label htmlFor="cookies-external" className="text-sm">
              <span className="block font-bold">{t("cookies.externalTitle")}</span>
              <span className="text-muted-foreground">{t("cookies.externalText")}</span>
            </label>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button type="button" onClick={() => save(external)} className={buttonClass}>
          {t("cookies.saveChoice")}
        </button>
        <button type="button" onClick={() => save(false)} className={buttonClass}>
          {t("cookies.rejectAll")}
        </button>
        <button type="button" onClick={() => save(true)} className={buttonClass}>
          {t("cookies.acceptAll")}
        </button>
        {consent && (
          <button
            type="button"
            onClick={() => setPanel("closed")}
            className="px-2 py-2 text-sm text-muted-foreground underline hover:text-foreground"
          >
            {t("cookies.cancel")}
          </button>
        )}
      </div>
    </>
  )
}

export default function CookieBanner() {
  const t = useT()
  const { panel, save, setPanel } = useConsent()
  const ref = useRef<HTMLDivElement>(null)

  // Al abrir los ajustes desde el footer, el foco pasa al panel (accesibilidad)
  useEffect(() => {
    if (panel === "settings") ref.current?.focus()
  }, [panel])

  if (panel === "closed") return null

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      tabIndex={-1}
      className="fixed inset-x-0 bottom-0 z-50 max-h-[90vh] overflow-y-auto border-t-4 border-brand bg-background px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-foreground shadow-[0_-8px_30px_rgba(0,0,0,0.25)] outline-none"
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <Logo className="h-12 w-auto shrink-0 md:h-14" />
          <h2 id="cookie-title" className="font-display text-2xl font-bold italic uppercase">
            {t("cookies.titleA")} <span className="text-azul">{t("cookies.titleB")}</span>
          </h2>
        </div>

        {panel === "banner" ? (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              {t("cookies.bannerText")}{" "}
              <Link to="/cookies" className="text-azul underline">
                {t("cookies.policyLink")}
              </Link>
              .
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => save(true)} className={buttonClass}>
                {t("cookies.acceptAll")}
              </button>
              <button type="button" onClick={() => save(false)} className={buttonClass}>
                {t("cookies.rejectAll")}
              </button>
              <button type="button" onClick={() => setPanel("settings")} className={buttonClass}>
                {t("cookies.configure")}
              </button>
            </div>
          </>
        ) : (
          <Settings />
        )}
      </div>
    </div>
  )
}