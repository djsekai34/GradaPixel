import { Link, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { confirmarSuscripcion, darDeBaja } from "@/biblioteca/boletin"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const contenidoLegal = {
  confirm: {
    title: "Confirmar suscripción",
    intro: "Último paso: pulsa el botón para confirmar que quieres recibir por correo los avisos de nuevos artículos.",
    button: "Confirmar mi suscripción",
    done: "¡Suscripción confirmada! Te avisaremos cuando publiquemos algo nuevo.",
  },
  unsubscribe: {
    title: "Darme de baja",
    intro: "Último paso: pulsa el botón para dejar de recibir los avisos de nuevos artículos.",
    button: "Darme de baja",
    done: "Te has dado de baja. No volverás a recibir avisos.",
  },
} as const

export default function PaginaTokenBoletin({ modo }: { modo: "confirm" | "unsubscribe" }) {
  const [parametros] = useSearchParams()
  const token = parametros.get("token") ?? ""
  const valido = UUID.test(token)
  const texto = contenidoLegal[modo]

  const mutacion = useMutation({
    mutationFn: () => (modo === "confirm" ? confirmarSuscripcion(token) : darDeBaja(token)),
  })

  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <title>{`${texto.title} | Grada Pixel`}</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="referrer" content="no-referrer" />

      <h1 className="font-display text-4xl font-bold italic uppercase leading-none md:text-5xl">
        {texto.title}
      </h1>

      {!valido ? (
        <p role="alert" className="mt-6 font-serif text-muted-foreground">
          Este enlace no es válido. Si lo has copiado, comprueba que está completo.
        </p>
      ) : mutacion.isSuccess ? (
        <div role="status" className="mt-6">
          <p className="font-serif text-lg">{texto.done}</p>
          {modo === "unsubscribe" && (
            <p className="mt-4 text-sm text-muted-foreground">
              ¿Ha sido un error?{" "}
              <Link to="/newsletter" className="text-azul underline">
                Vuelve a suscribirte
              </Link>
              .
            </p>
          )}
          <Link
            to="/"
            className="mt-6 inline-block font-display text-xl font-bold uppercase italic text-azul"
          >
            Ir a la portada
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 font-serif text-muted-foreground">{texto.intro}</p>
          {mutacion.isError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {mutacion.error instanceof Error ? mutacion.error.message : "No se ha podido completar."}
            </p>
          )}
          <button
            type="button"
            disabled={mutacion.isPending}
            onClick={() => mutacion.mutate()}
            className="mt-6 bg-brand px-6 py-2 font-display text-lg font-bold uppercase italic tracking-wide text-white transition-colors hover:bg-azul disabled:opacity-50"
          >
            {mutacion.isPending ? "Un momento…" : texto.button}
          </button>
        </>
      )}
    </main>
  )
}
