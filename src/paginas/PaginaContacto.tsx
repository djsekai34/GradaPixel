import { Mail } from "lucide-react"
import FormularioContacto from "@/componentes/contacto/FormularioContacto"
import { useT } from "@/componentes/idioma/useT"
import { contactoHabilitado } from "@/biblioteca/contacto"
import { sitio } from "@/biblioteca/sitio"

export default function PaginaContacto() {
  const t = useT()

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <title>{t("contact.pageTitle", { name: sitio.name })}</title>
      <meta name="description" content={t("contact.metaDescription", { name: sitio.name })} />

      <h1 className="font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
        {t("contact.h1a")}
        <span className="text-azul">{t("contact.h1b")}</span>
      </h1>
      <p className="mt-4 max-w-2xl font-serif text-lg text-muted-foreground">
        {t("contact.intro", { name: sitio.name })}
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <section aria-label={t("contact.formAria")}>
          {contactoHabilitado ? (
            <FormularioContacto />
          ) : (
            <p className="border border-border bg-card p-5 font-serif text-muted-foreground">
              {t("contact.unavailable")}{" "}
              <a href={`mailto:${sitio.email}`} className="text-azul underline">
                {sitio.email}
              </a>
              .
            </p>
          )}
        </section>

        <aside className="space-y-4">
          <div className="border border-border bg-card p-5">
            <h2 className="font-display text-xl font-bold italic uppercase">
              {t("contact.directA")} <span className="text-azul">{t("contact.directB")}</span>
            </h2>
            <a
              href={`mailto:${sitio.email}`}
              className="mt-3 inline-flex items-center gap-2 text-sm underline underline-offset-2 hover:text-azul"
            >
              <Mail size={16} aria-hidden="true" />
              {sitio.email}
            </a>
          </div>

          <div className="border border-border bg-card p-5">
            <h2 className="font-display text-xl font-bold italic uppercase">
              {t("contact.fixA")} <span className="text-azul">{t("contact.fixB")}</span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("contact.fixText")}</p>
          </div>
        </aside>
      </div>
    </main>
  )
}