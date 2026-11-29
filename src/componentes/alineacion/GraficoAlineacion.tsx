import type { Ref } from "react"
import logoDark from "@/recursos/logo-oscuro.png"
import logoLight from "@/recursos/logo-claro.png"
import {
  LIENZO_W,
  altoLienzo,
  estiloEncuadre,
  disposicionPuestos,
  type DatosAlineacion,
  type TemaAlineacion,
} from "@/biblioteca/alineacion"
import { FUENTE_PANTALLA, ajustarNombre, useFuentesListas } from "@/biblioteca/texto-alineacion"

const AZUL = "#0a84ff"
const MARCA = "#08245b"
const FRANJA = ["#dc1c24", "#0a9e1f", "#ff7a00", "#f5d90a", "#5b21e6"]

// Lo que ocupa la cajita del nombre además del texto: relleno (14 + 14), borde (6) y un poco de margen
const RELLENO_ETIQUETA = 40
const MAXIMO_ETIQUETA = 340

interface Paleta {
  bg: string
  text: string
  muted: string
  chipBg: string
  chipText: string
  photoBg: string
  initial: string
  stripes: [string, string]
  lines: string
  logo: string
}

// Colores fijos para cada estilo: así la imagen sale siempre igual
const PALETAS: Record<TemaAlineacion, Paleta> = {
  dark: {
    bg: "#000000",
    text: "#ffffff",
    muted: "rgba(255,255,255,0.72)",
    chipBg: "rgba(0,0,0,0.85)",
    chipText: "#ffffff",
    photoBg: "#0a2a52",
    initial: "rgba(255,255,255,0.8)",
    stripes: ["#0b3a1e", "#0e4725"],
    lines: "rgba(255,255,255,0.35)",
    logo: logoDark,
  },
  light: {
    bg: "#f4f6fa",
    text: "#0b1220",
    muted: "rgba(11,18,32,0.7)",
    chipBg: "rgba(255,255,255,0.95)",
    chipText: "#0b1220",
    photoBg: "#d6e4f7",
    initial: "rgba(11,18,32,0.6)",
    stripes: ["#2f8f4e", "#37a057"],
    lines: "rgba(255,255,255,0.75)",
    logo: logoLight,
  },
}

const TAMANOS = {
  portrait: { photo: 118, card: 176, name: 28, badge: 40 },
  square: { photo: 90, card: 150, name: 24, badge: 32 },
}

function LineasCampo({ w, h, linea }: { w: number; h: number; linea: string }) {
  const cajaW = w * 0.56
  const cajaH = h * 0.16
  const seisW = w * 0.28
  const seisH = h * 0.065

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <g fill="none" stroke={linea} strokeWidth={4}>
        <line x1={0} y1={h / 2} x2={w} y2={h / 2} />
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.13} />
        <rect x={(w - cajaW) / 2} y={h - cajaH} width={cajaW} height={cajaH} />
        <rect x={(w - seisW) / 2} y={h - seisH} width={seisW} height={seisH} />
        <rect x={(w - cajaW) / 2} y={0} width={cajaW} height={cajaH} />
        <rect x={(w - seisW) / 2} y={0} width={seisW} height={seisH} />
      </g>
      <circle cx={w / 2} cy={h / 2} r={7} fill={linea} />
    </svg>
  )
}

export default function GraficoAlineacion({
  alineacion,
  refRaiz,
  idioma = "es",
}: {
  alineacion: DatosAlineacion
  refRaiz?: Ref<HTMLDivElement>
  idioma?: "es" | "en"
}) {
  // Las medidas de los nombres dependen de la fuente: se recalculan cuando ya está cargada
  useFuentesListas()

  const H = altoLienzo(alineacion.format)
  const c = TAMANOS[alineacion.format]
  const p = PALETAS[alineacion.theme]
  const puestos = disposicionPuestos(alineacion.formation)

  // Altura del campo: todo lo demás tiene medidas fijas
  const campoW = LIENZO_W - 80
  const campoH = H - 400

  // La cajita del nombre cuelga de la foto. La tarjeta reserva el hueco de una línea,
  // así las fotos de una fila quedan alineadas aunque un nombre ocupe dos líneas.
  const etiquetaUnaLinea = Math.round(c.name * 1.15) + 4
  const altoTarjeta = c.photo + 8 + etiquetaUnaLinea

  return (
    <div
      ref={refRaiz}
      style={{
        position: "relative",
        width: LIENZO_W,
        height: H,
        background: p.bg,
        color: p.text,
        fontFamily: FUENTE_PANTALLA,
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* Franja con los cinco colores del logo */}
      <div style={{ display: "flex", height: 10 }}>
        {FRANJA.map((color) => (
          <div key={color} style={{ flex: 1, background: color }} />
        ))}
      </div>

      {/* Cabecera */}
      <div
        style={{
          height: 170,
          padding: "0 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <img src={p.logo} alt="" style={{ height: 112, width: "auto", display: "block" }} />
        <div style={{ textAlign: "right", maxWidth: 640 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 700,
              fontStyle: "italic",
              textTransform: "uppercase",
              lineHeight: 1,
            }}
          >
            {alineacion.title || (idioma === "en" ? "Lineup" : "Alineación")}
          </div>
          {alineacion.subtitle && (
            <div style={{ marginTop: 8, fontSize: 28, color: p.muted }}>{alineacion.subtitle}</div>
          )}
        </div>
      </div>

      {/* Banda con el escudo, el equipo y la formación */}
      <div
        style={{
          margin: "0 40px",
          height: 84,
          background: MARCA,
          color: "#ffffff",
          borderLeft: `14px solid ${alineacion.primary}`,
          padding: "0 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, minWidth: 0 }}>
          {alineacion.crest && (
            <img
              src={alineacion.crest}
              alt=""
              crossOrigin="anonymous"
              style={{ height: 60, width: 60, objectFit: "contain", display: "block", flexShrink: 0 }}
            />
          )}
          <div
            style={{
              fontSize: 56,
              fontWeight: 700,
              fontStyle: "italic",
              textTransform: "uppercase",
              lineHeight: 1,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {alineacion.team || (idioma === "en" ? "Team" : "Equipo")}
          </div>
        </div>
        <div
          style={{
            background: AZUL,
            padding: "4px 22px",
            transform: "skewX(-12deg)",
            flexShrink: 0,
            marginLeft: 16,
          }}
        >
          <div
            style={{
              transform: "skewX(12deg)",
              fontSize: 40,
              fontWeight: 700,
              fontStyle: "italic",
              lineHeight: 1.1,
              color: "#ffffff",
            }}
          >
            {alineacion.formation}
          </div>
        </div>
      </div>

      {/* Campo */}
      <div
        style={{
          position: "relative",
          margin: "20px 40px 0",
          width: campoW,
          height: campoH,
          overflow: "hidden",
          background: `repeating-linear-gradient(0deg, ${p.stripes[0]} 0px, ${p.stripes[0]} 110px, ${p.stripes[1]} 110px, ${p.stripes[1]} 220px)`,
          boxShadow: `inset 0 0 0 4px ${p.lines}`,
        }}
      >
        <LineasCampo w={campoW} h={campoH} linea={p.lines} />

        {alineacion.players.map((jugador, i) => {
          const puesto = puestos[i]
          if (!puesto) return null

          // El nombre puede ocupar tanto como el hueco entre un jugador y el de al lado
          const cantidadFilas = puestos.filter((s) => Math.abs(s.y - puesto.y) < 0.01).length
          const espaciado = campoW / (cantidadFilas + 1)
          const maximoTexto = Math.min(espaciado - 8, MAXIMO_ETIQUETA) - RELLENO_ETIQUETA
          const ajuste = ajustarNombre(jugador.name, c.name, maximoTexto)

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${puesto.x}%`,
                top: `${puesto.y}%`,
                width: c.card,
                height: altoTarjeta,
                transform: "translate(-50%, -50%)",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: c.photo,
                  height: c.photo,
                  margin: "0 auto",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    border: `5px solid ${alineacion.primary}`,
                    background: p.photoBg,
                    overflow: "hidden",
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {jugador.photo ? (
                    <img
                      src={jugador.photo}
                      alt=""
                      crossOrigin="anonymous"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        objectPosition: "50% 18%",
                        display: "block",
                        ...estiloEncuadre(jugador),
                      }}
                    />
                  ) : (
                    <span
                      style={{
                        fontSize: c.photo * 0.5,
                        fontWeight: 700,
                        fontStyle: "italic",
                        color: p.initial,
                      }}
                    >
                      {jugador.number}
                    </span>
                  )}
                </div>

                {jugador.photo && jugador.number && (
                  <div
                    style={{
                      position: "absolute",
                      right: -10,
                      bottom: -4,
                      minWidth: c.badge,
                      height: c.badge * 0.8,
                      padding: "0 8px",
                      background: AZUL,
                      color: "#ffffff",
                      transform: "skewX(-12deg)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxSizing: "border-box",
                    }}
                  >
                    <span
                      style={{
                        transform: "skewX(12deg)",
                        fontSize: c.badge * 0.7,
                        fontWeight: 700,
                        fontStyle: "italic",
                        lineHeight: 1,
                      }}
                    >
                      {jugador.number}
                    </span>
                  </div>
                )}
              </div>

              {/* Nombre: cuelga de la foto y se adapta al espacio, sin cortarse */}
              <div
                style={{
                  position: "absolute",
                  top: c.photo + 8,
                  left: "50%",
                  transform: "translateX(-50%) skewX(-12deg)",
                  background: p.chipBg,
                  color: p.chipText,
                  borderLeft: `6px solid ${alineacion.primary}`,
                  padding: "2px 14px",
                  boxSizing: "border-box",
                  whiteSpace: "nowrap",
                }}
              >
                <div
                  style={{
                    transform: "skewX(12deg)",
                    fontSize: ajuste.size,
                    fontWeight: 700,
                    fontStyle: "italic",
                    textTransform: "uppercase",
                    lineHeight: 1.15,
                    textAlign: "center",
                  }}
                >
                  {ajuste.lines.map((linea, k) => (
                    <div key={k}>{linea}</div>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Pie: entrenador a la izquierda, crédito de las fotos a la derecha */}
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          bottom: 0,
          height: 96,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 0 }}>
          {alineacion.coachPhoto && (
            <img
              src={alineacion.coachPhoto}
              alt=""
              crossOrigin="anonymous"
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                border: `4px solid ${alineacion.primary}`,
                objectFit: "cover",
                objectPosition: "50% 18%",
                display: "block",
                boxSizing: "border-box",
                flexShrink: 0,
              }}
            />
          )}
          {alineacion.coach && (
            <div style={{ fontSize: 30, color: p.muted, lineHeight: 1.2 }}>
              {idioma === "en" ? "Coach" : "DT"}: {alineacion.coach}
            </div>
          )}
        </div>
        {alineacion.credit && (
          <div style={{ fontSize: 22, color: p.muted, textAlign: "right", maxWidth: 480, lineHeight: 1.2 }}>
            {alineacion.credit}
          </div>
        )}
      </div>
    </div>
  )
}