import { resumenParrilla, type DatosParrilla } from "@/biblioteca/parrilla"
import { useEsOscuro } from "@/biblioteca/usar-tema"
import ParrillaEscalada from "./ParrillaEscalada"

export default function BloqueParrilla({ parrilla, idioma = "es" }: { parrilla: DatosParrilla; idioma?: "es" | "en" }) {
  const oscuro = useEsOscuro()
  const tematizado: DatosParrilla = { ...parrilla, theme: oscuro ? "dark" : "light" }

  return (
    // La imagen se describe con texto para los lectores de pantalla
    <div role="img" aria-label={resumenParrilla(parrilla, idioma)} className="mx-auto w-full max-w-3xl">
      <ParrillaEscalada parrilla={tematizado} />
    </div>
  )
}