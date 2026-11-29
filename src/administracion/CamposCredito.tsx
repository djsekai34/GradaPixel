import { useId } from "react"
import Credito from "@/componentes/articulos/Credito"
import {
  detectarPlataforma,
  esEleccionPlataforma,
  informacionPlataforma,
  ordenPlataforma,
  type EleccionPlataformaCredito,
} from "@/biblioteca/plataformas-credito"
import { useIconosCredito } from "@/biblioteca/consultas"
import { urlExternoSeguro } from "@/biblioteca/url"
import { claseEntrada } from "./estilos"

export interface ValorCredito {
  text: string
  url: string
  platform: EleccionPlataformaCredito
}

interface Propiedades {
  valor: ValorCredito
  alCambiar: (valor: ValorCredito) => void
  etiquetaTexto?: string
}

export default function CamposCredito({
  valor,
  alCambiar,
  etiquetaTexto = "Crédito: nombre o usuario (opcional)",
}: Propiedades) {
  const uid = useId()
  const iconos = useIconosCredito()

  const seguro = urlExternoSeguro(valor.url)
  const urlInvalida = valor.url.trim() !== "" && seguro === null
  const detectado = seguro ? informacionPlataforma[detectarPlataforma(seguro)].label : null
  const tieneVistaPrevia = valor.text.trim() !== "" || seguro !== null

  return (
    <div className="space-y-3 border border-border p-3">
      <div>
        <label htmlFor={`${uid}-text`} className="mb-1 block text-sm font-bold">
          {etiquetaTexto}
        </label>
        <input
          id={`${uid}-text`}
          value={valor.text}
          maxLength={200}
          placeholder="u/usuario, @usuario, nombre del fotógrafo…"
          onChange={(e) => alCambiar({ ...valor, text: e.target.value })}
          className={claseEntrada}
        />
      </div>

      <div>
        <label htmlFor={`${uid}-url`} className="mb-1 block text-sm font-bold">
          Enlace del crédito (opcional)
        </label>
        <input
          id={`${uid}-url`}
          value={valor.url}
          maxLength={500}
          placeholder="https://www.reddit.com/user/…"
          onChange={(e) => alCambiar({ ...valor, url: e.target.value })}
          className={claseEntrada}
        />
        {urlInvalida && (
          <p role="alert" className="mt-1 text-sm text-destructive">
            El enlace debe empezar por https://
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${uid}-platform`} className="mb-1 block text-sm font-bold">
          Icono
        </label>
        <select
          id={`${uid}-platform`}
          value={valor.platform}
          onChange={(e) => {
            const v = e.target.value
            if (esEleccionPlataforma(v)) alCambiar({ ...valor, platform: v })
          }}
          className={claseEntrada}
        >
          <option value="auto">
            {detectado ? `Automático (detectado: ${detectado})` : "Automático (según el enlace)"}
          </option>
          <option value="none">Sin icono</option>
          {ordenPlataforma.map((p) => (
            <option key={p} value={p}>
              {informacionPlataforma[p].label}
            </option>
          ))}
          {iconos.data && iconos.data.length > 0 && (
            <optgroup label="Mis iconos">
              {iconos.data.map((i) => (
                <option key={i.slug} value={`custom:${i.slug}`}>
                  {i.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <p className="mt-1 text-xs text-muted-foreground">
          Los iconos se ven en blanco con el modo oscuro y en negro con el modo claro. Puedes añadir
          los tuyos en el apartado «Iconos» del panel.
        </p>
      </div>

      {tieneVistaPrevia ? (
        <div className="text-sm text-muted-foreground">
          <p className="mb-1 text-xs font-bold">Así se verá:</p>
          <Credito texto={valor.text} url={valor.url} plataforma={valor.platform} />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Escribe un nombre o un enlace para que el crédito, y su icono, se vean. Con los dos campos
          vacíos no se muestra nada.
        </p>
      )}
    </div>
  )
}