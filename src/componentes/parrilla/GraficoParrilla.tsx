import type { Ref } from "react"
import logoDark from "@/recursos/logo-oscuro.png"
import logoLight from "@/recursos/logo-claro.png"
import { PARRILLA_W, altoParrilla, legibleSobre, type DatosParrilla, type TemaParrilla } from "@/biblioteca/parrilla"
import { ajustarMeta, ajustarEnUnaLinea } from "@/biblioteca/texto-parrilla"
import { estiloEncuadre } from "@/biblioteca/alineacion"
import { FUENTE_PANTALLA, useFuentesListas } from "@/biblioteca/texto-alineacion"

const AZUL = "#0a84ff"
const POLE = "#f5d90a"
const FRANJA = ["#dc1c24", "#0a9e1f", "#ff7a00", "#f5d90a", "#5b21e6"]

interface Paleta {
  bg: string
  text: string
  muted: string
  cell: string
  photoBg: string
  initial: string
  logo: string
}

const PALETAS: Record<TemaParrilla, Paleta> = {
  dark: {
    bg: "#000000",
    text: "#ffffff",
    muted: "rgba(255,255,255,0.7)",
    cell: "rgba(255,255,255,0.08)",
    photoBg: "#1c1c1c",
    initial: "rgba(255,255,255,0.8)",
    logo: logoDark,
  },
  light: {
    bg: "#f4f6fa",
    text: "#0b1220",
    muted: "rgba(11,18,32,0.7)",
    cell: "rgba(11,18,32,0.07)",
    photoBg: "#d6e4f7",
    initial: "rgba(11,18,32,0.6)",
    logo: logoLight,
  },
}

const limitar = (v: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, v))

export default function GraficoParrilla({
  parrilla,
  refRaiz,
}: {
  parrilla: DatosParrilla
  refRaiz?: Ref<HTMLDivElement>
}) {
  // Las medidas de los nombres dependen de la fuente: se recalculan cuando ya está cargada
  useFuentesListas()

  const p = PALETAS[parrilla.theme]
  const H = altoParrilla(parrilla.format)
  const n = parrilla.drivers.length
  const filas = Math.ceil(n / 2)

  const SUPERIOR = 176
  const INFERIOR = 76
  // La columna derecha va medio puesto más atrás, como en una parrilla de verdad
  const filaH = (H - SUPERIOR - INFERIOR) / (filas + 0.5)
  const celdaH = Math.round(filaH - 10)

  const foto = Math.min(celdaH - 10, 88)
  const columnaW = 490
  const columnaX = [40, PARRILLA_W - 40 - columnaW]
  const insigniaW = 58
  const tieneTiempos = parrilla.drivers.some((d) => d.time.trim() !== "")
  const tiempoW = tieneTiempos ? 112 : 0
  const textoW = columnaW - 8 - 8 - insigniaW - foto - 20 - 12 - tiempoW

  const baseApellido = Math.round(limitar(celdaH * 0.46, 24, 40))
  const baseMeta = Math.round(limitar(celdaH * 0.24, 14, 22))
  const tamanoTiempo = Math.round(limitar(celdaH * 0.34, 18, 26))
  const tamanoNum = Math.round(limitar(foto * 0.3, 14, 22))

  return (
    <div
      ref={refRaiz}
      style={{
        position: "relative",
        width: PARRILLA_W,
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
          height: 150,
          padding: "0 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <img src={p.logo} alt="" style={{ height: 100, width: "auto", display: "block" }} />
        <div style={{ textAlign: "right", maxWidth: 660 }}>
          <div
            style={{
              fontSize: 54,
              fontWeight: 700,
              fontStyle: "italic",
              textTransform: "uppercase",
              lineHeight: 1,
            }}
          >
            {parrilla.title || "Parrilla de salida"}
          </div>
          {parrilla.subtitle && (
            <div style={{ marginTop: 8, fontSize: 26, color: p.muted }}>{parrilla.subtitle}</div>
          )}
        </div>
      </div>

      {/* Parrilla */}
      {parrilla.drivers.map((d, i) => {
        const columna = i % 2
        const fila = Math.floor(i / 2)
        const y = SUPERIOR + fila * filaH + (columna === 1 ? filaH / 2 : 0)
        const pole = i === 0

        const palabras = d.name.trim().split(/\s+/).filter(Boolean)
        const apellido = (palabras.length > 0 ? palabras[palabras.length - 1] : "—").toUpperCase()
        const primero = palabras.slice(0, -1).join(" ").toUpperCase()
        const equipo = d.team.trim().toUpperCase()

        const tamanoNombre = ajustarEnUnaLinea(apellido, baseApellido, textoW)
        const meta = ajustarMeta([primero && equipo ? `${primero} · ${equipo}` : "", equipo, primero], baseMeta, textoW)

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: columnaX[columna],
              top: y,
              width: columnaW,
              height: celdaH,
              background: p.cell,
              borderLeft: `8px solid ${d.color}`,
              display: "flex",
              alignItems: "center",
              gap: 10,
              paddingRight: 12,
              boxSizing: "border-box",
            }}
          >
            {/* Puesto de salida */}
            <div
              style={{
                marginLeft: 8,
                width: insigniaW,
                height: Math.round(celdaH * 0.6),
                background: pole ? POLE : AZUL,
                color: pole ? "#000000" : "#ffffff",
                transform: "skewX(-12deg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  transform: "skewX(12deg)",
                  fontSize: Math.round(celdaH * 0.42),
                  fontWeight: 700,
                  fontStyle: "italic",
                  lineHeight: 1,
                }}
              >
                {i + 1}
              </span>
            </div>

            {/* Foto con el número del coche */}
            <div style={{ position: "relative", width: foto, height: foto, flexShrink: 0 }}>
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  border: `4px solid ${d.color}`,
                  background: p.photoBg,
                  overflow: "hidden",
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {d.photo ? (
                  <img
                    src={d.photo}
                    alt=""
                    crossOrigin="anonymous"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "50% 18%",
                      display: "block",
                      ...estiloEncuadre(d),
                    }}
                  />
                ) : (
                  <span
                    style={{
                      fontSize: foto * 0.45,
                      fontWeight: 700,
                      fontStyle: "italic",
                      color: p.initial,
                    }}
                  >
                    {d.number}
                  </span>
                )}
              </div>

              {d.photo && d.number && (
                <div
                  style={{
                    position: "absolute",
                    right: -8,
                    bottom: -4,
                    minWidth: tamanoNum + 14,
                    height: tamanoNum + 8,
                    padding: "0 6px",
                    background: d.color,
                    color: legibleSobre(d.color),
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
                      fontSize: tamanoNum,
                      fontWeight: 700,
                      fontStyle: "italic",
                      lineHeight: 1,
                    }}
                  >
                    {d.number}
                  </span>
                </div>
              )}
            </div>

            {/* Nombre y equipo */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
              }}
            >
              {meta.text && (
                <div
                  style={{
                    fontSize: meta.size,
                    fontWeight: 600,
                    color: p.muted,
                    lineHeight: 1.1,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {meta.text}
                </div>
              )}
              <div
                style={{
                  fontSize: tamanoNombre,
                  fontWeight: 700,
                  fontStyle: "italic",
                  lineHeight: 1.05,
                  whiteSpace: "nowrap",
                }}
              >
                {apellido}
              </div>
            </div>

            {/* Tiempo o diferencia */}
            {tieneTiempos && (
              <div
                style={{
                  width: tiempoW,
                  textAlign: "right",
                  fontSize: tamanoTiempo,
                  fontWeight: 700,
                  fontStyle: "italic",
                  color: p.muted,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {d.time}
              </div>
            )}
          </div>
        )
      })}

      {/* Pie: crédito de las fotos */}
      {parrilla.credit && (
        <div
          style={{
            position: "absolute",
            left: 40,
            right: 40,
            bottom: 0,
            height: INFERIOR,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            fontSize: 22,
            color: p.muted,
            textAlign: "right",
          }}
        >
          {parrilla.credit}
        </div>
      )}
    </div>
  )
}