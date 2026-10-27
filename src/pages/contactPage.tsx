import { Mail } from "lucide-react"
import ContactForm from "@/components/contact/ContactForm"
import { useT } from "@/components/language/useT"
import { contactEnabled } from "@/lib/contact"
import { site } from "@/lib/site"

export default function ContactPage() {
  const t = useT()

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <title>{t("contact.pageTitle", { name: site.name })}</title>
      <meta name="description" content={t("contact.metaDescription", { name: site.name })} />

      <h1 className="font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
        {t("contact.h1a")}
        <span className="text-azul">{t("contact.h1b")}</span>
      </h1>
      <p className="mt-4 max-w-2xl font-serif text-lg text-muted-foreground">
        {t("contact.intro", { name: site.name })}
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <section aria-label={t("contact.formAria")}>
          {contactEnabled ? (
            <ContactForm />
          ) : (
            <p className="border border-border bg-card p-5 font-serif text-muted-foreground">
              {t("contact.unavailable")}{" "}
              <a href={`mailto:${site.email}`} className="text-azul underline">
                {site.email}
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
              href={`mailto:${site.email}`}
              className="mt-3 inline-flex items-center gap-2 text-sm underline underline-offset-2 hover:text-azul"
            >
              <Mail size={16} aria-hidden="true" />
              {site.email}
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