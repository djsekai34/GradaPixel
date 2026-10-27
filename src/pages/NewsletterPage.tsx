import { useId, useState, type FormEvent } from "react"
import { useMutation } from "@tanstack/react-query"
import { useT } from "@/components/language/useT"
import { errorText } from "@/components/newsletter/error-text"
import NewsletterForm from "@/components/newsletter/NewsletterForm"
import { fieldClass } from "@/lib/form-styles"
import { requestUnsubscribeLink } from "@/lib/newsletter"
import { site } from "@/lib/site"

function UnsubscribeRequest() {
  const t = useT()
  const uid = useId()
  const [email, setEmail] = useState("")
  const mutation = useMutation({ mutationFn: () => requestUnsubscribeLink(email.trim()) })

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (email.trim()) mutation.mutate()
  }

  if (mutation.isSuccess) {
    return (
      <p role="status" className="border border-azul bg-azul/10 p-4 text-sm">
        {t("newsletter.unsubscribeSent")}
      </p>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <label htmlFor={`${uid}-email`} className="mb-1 block text-sm font-bold">
          {t("newsletter.yourEmail")}
        </label>
        <input
          id={`${uid}-email`}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
        />
      </div>

      {mutation.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(mutation.error, t, "newsletter.err.unsubscribeLink")}
        </p>
      )}

      <button
        type="submit"
        disabled={email.trim() === "" || mutation.isPending}
        className="border border-foreground px-5 py-2 font-display text-base font-bold uppercase italic tracking-wide transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-50"
      >
        {mutation.isPending ? t("newsletter.sending") : t("newsletter.sendUnsubscribeLink")}
      </button>
    </form>
  )
}

export default function NewsletterPage() {
  const t = useT()

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <title>{t("newsletter.pageTitle", { name: site.name })}</title>
      <meta name="description" content={t("newsletter.metaDescription")} />

      <h1 className="font-display text-4xl font-bold italic uppercase leading-none md:text-6xl">
        {t("newsletter.h1a")}
        <span className="text-azul">{t("newsletter.h1b")}</span>
      </h1>
      <p className="mt-4 font-serif text-lg text-muted-foreground">{t("newsletter.intro")}</p>

      <section aria-labelledby="subscribe-title" className="mt-10 max-w-md">
        <h2 id="subscribe-title" className="font-display text-2xl font-bold italic uppercase">
          {t("newsletter.subscribeTitle")}
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">{t("newsletter.subscribeHint")}</p>
        <NewsletterForm />
      </section>

      <section aria-labelledby="unsubscribe-title" className="mt-12 max-w-md border-t border-border pt-8">
        <h2 id="unsubscribe-title" className="font-display text-2xl font-bold italic uppercase">
          {t("newsletter.unsubscribeTitle")}
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">{t("newsletter.unsubscribeHint")}</p>
        <UnsubscribeRequest />
      </section>
    </main>
  )
}