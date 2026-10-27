import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useT } from "@/components/language/useT"
import { Rating } from "@/components/reui/rating"
import { ratingsEnabled } from "@/lib/supabase"
import { getMyVote, getRating, saveMyVote, vote } from "@/lib/ratings"

export default function ArticleVoting({ slug }: { slug: string }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [myVote, setMyVote] = useState<number | null>(() => getMyVote(slug))

  const results = useQuery({
    queryKey: ["rating", slug],
    queryFn: () => getRating(slug),
    enabled: ratingsEnabled && myVote !== null,
  })

  const mutation = useMutation({
    mutationFn: (value: number) => vote(slug, value),
    onSuccess: (data, value) => {
      saveMyVote(slug, value)
      setMyVote(value)
      queryClient.setQueryData(["rating", slug], data)
    },
  })

  if (!ratingsEnabled) return null

  function handleVote(value: number) {
    if (!Number.isInteger(value) || value < 1 || value > 5) return
    mutation.mutate(value)
  }

  const votesText = (n: number) => (n === 1 ? t("voting.voteOne") : t("voting.voteMany", { n: String(n) }))

  return (
    <section aria-label={t("voting.aria")} className="mt-10 border-t border-border pt-6">
      <h2 className="font-display text-2xl font-bold italic uppercase">
        {myVote === null ? t("voting.askTitle") : t("voting.thanksTitle")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {myVote === null ? t("voting.askText") : t("voting.changeText")}
      </p>

      <div className="mt-3 flex items-center gap-3">
        <Rating rating={myVote ?? 0} editable onRatingChange={handleVote} />
        {mutation.isPending && (
          <span className="text-sm text-muted-foreground">{t("voting.sending")}</span>
        )}
      </div>

      {mutation.isError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t("voting.saveError")}
        </p>
      )}

      {myVote !== null && (
        <div className="mt-6">
          <p className="font-display text-base font-bold uppercase italic text-muted-foreground">
            {t("voting.averageTitle")}
          </p>

          {results.isPending && (
            <p className="mt-2 text-sm text-muted-foreground">{t("voting.loading")}</p>
          )}

          {results.isError && (
            <p className="mt-2 text-sm text-muted-foreground">{t("voting.loadError")}</p>
          )}

          {results.data && (
            <div
              className="mt-2 flex items-center gap-3"
              role="img"
              aria-label={t("voting.averageAria", {
                avg: String(results.data.average),
                votes: votesText(results.data.votes),
              })}
            >
              <Rating rating={results.data.average} />
              <span className="font-display text-xl font-bold italic leading-none">
                {results.data.average.toFixed(1)}
                <span className="text-muted-foreground">/5</span>
              </span>
              <span className="text-sm text-muted-foreground">{votesText(results.data.votes)}</span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}