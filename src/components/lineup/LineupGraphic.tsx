import type { Ref } from "react";
import logoDark from "@/assets/logo-dark.png";
import logoLight from "@/assets/logo-light.png";
import {
  CANVAS_W,
  canvasHeight,
  slotLayout,
  type LineupData,
  type LineupTheme,
} from "@/lib/lineup";

const DISPLAY = "'Barlow Condensed', Impact, 'Arial Narrow', sans-serif";
const AZUL = "#0a84ff";
const BRAND = "#08245b";
const STRIP = ["#dc1c24", "#0a9e1f", "#ff7a00", "#f5d90a", "#5b21e6"];

interface Palette {
  bg: string;
  text: string;
  muted: string;
  chipBg: string;
  chipText: string;
  photoBg: string;
  initial: string;
  stripes: [string, string];
  lines: string;
  logo: string;
}

// Colores fijos para cada estilo: así la imagen sale siempre igual
const PALETTES: Record<LineupTheme, Palette> = {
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
};

const SIZES = {
  portrait: { photo: 118, card: 176, name: 28, badge: 40 },
  square: { photo: 90, card: 150, name: 24, badge: 32 },
};

function PitchLines({ w, h, line }: { w: number; h: number; line: string }) {
  const boxW = w * 0.56;
  const boxH = h * 0.16;
  const sixW = w * 0.28;
  const sixH = h * 0.065;

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <g fill="none" stroke={line} strokeWidth={4}>
        <line x1={0} y1={h / 2} x2={w} y2={h / 2} />
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.13} />
        <rect x={(w - boxW) / 2} y={h - boxH} width={boxW} height={boxH} />
        <rect x={(w - sixW) / 2} y={h - sixH} width={sixW} height={sixH} />
        <rect x={(w - boxW) / 2} y={0} width={boxW} height={boxH} />
        <rect x={(w - sixW) / 2} y={0} width={sixW} height={sixH} />
      </g>
      <circle cx={w / 2} cy={h / 2} r={7} fill={line} />
    </svg>
  );
}

export default function LineupGraphic({
  lineup,
  rootRef,
  lang = "es",
}: {
  lineup: LineupData;
  rootRef?: Ref<HTMLDivElement>;
  lang?: "es" | "en";
}) {
  const H = canvasHeight(lineup.format);
  const c = SIZES[lineup.format];
  const p = PALETTES[lineup.theme];
  const slots = slotLayout(lineup.formation);

  // Altura del campo: todo lo demás tiene medidas fijas
  const pitchW = CANVAS_W - 80;
  const pitchH = H - 400;

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        width: CANVAS_W,
        height: H,
        background: p.bg,
        color: p.text,
        fontFamily: DISPLAY,
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* Franja con los cinco colores del logo */}
      <div style={{ display: "flex", height: 10 }}>
        {STRIP.map((color) => (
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
        <img
          src={p.logo}
          alt=""
          style={{ height: 112, width: "auto", display: "block" }}
        />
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
            {lineup.title || (lang === "en" ? "Lineup" : "Alineación")}{" "}
          </div>
          {lineup.subtitle && (
            <div style={{ marginTop: 8, fontSize: 28, color: p.muted }}>
              {lineup.subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Banda con el escudo, el equipo y la formación */}
      <div
        style={{
          margin: "0 40px",
          height: 84,
          background: BRAND,
          color: "#ffffff",
          borderLeft: `14px solid ${lineup.primary}`,
          padding: "0 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            minWidth: 0,
          }}
        >
          {lineup.crest && (
            <img
              src={lineup.crest}
              alt=""
              crossOrigin="anonymous"
              style={{
                height: 60,
                width: 60,
                objectFit: "contain",
                display: "block",
                flexShrink: 0,
              }}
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
            {lineup.team || (lang === "en" ? "Team" : "Equipo")}{" "}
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
            {lineup.formation}
          </div>
        </div>
      </div>

      {/* Campo */}
      <div
        style={{
          position: "relative",
          margin: "20px 40px 0",
          width: pitchW,
          height: pitchH,
          overflow: "hidden",
          background: `repeating-linear-gradient(0deg, ${p.stripes[0]} 0px, ${p.stripes[0]} 110px, ${p.stripes[1]} 110px, ${p.stripes[1]} 220px)`,
          boxShadow: `inset 0 0 0 4px ${p.lines}`,
        }}
      >
        <PitchLines w={pitchW} h={pitchH} line={p.lines} />

        {lineup.players.map((player, i) => {
          const slot = slots[i];
          if (!slot) return null;
          const nameSize = player.name.length > 13 ? c.name - 5 : c.name;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${slot.x}%`,
                top: `${slot.y}%`,
                width: c.card,
                transform: "translate(-50%, -50%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: c.photo,
                  height: c.photo,
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    border: `5px solid ${lineup.primary}`,
                    background: p.photoBg,
                    overflow: "hidden",
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {player.photo ? (
                    <img
                      src={player.photo}
                      alt=""
                      crossOrigin="anonymous"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        objectPosition: "50% 18%",
                        display: "block",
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
                      {player.number}
                    </span>
                  )}
                </div>

                {player.photo && player.number && (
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
                      {player.number}
                    </span>
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: 8,
                  maxWidth: c.card,
                  background: p.chipBg,
                  color: p.chipText,
                  borderLeft: `6px solid ${lineup.primary}`,
                  padding: "2px 14px",
                  transform: "skewX(-12deg)",
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    transform: "skewX(12deg)",
                    fontSize: nameSize,
                    fontWeight: 700,
                    fontStyle: "italic",
                    textTransform: "uppercase",
                    lineHeight: 1.15,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {player.name || "—"}
                </div>
              </div>
            </div>
          );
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
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            minWidth: 0,
          }}
        >
          {lineup.coachPhoto && (
            <img
              src={lineup.coachPhoto}
              alt=""
              crossOrigin="anonymous"
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                border: `4px solid ${lineup.primary}`,
                objectFit: "cover",
                objectPosition: "50% 18%",
                display: "block",
                boxSizing: "border-box",
                flexShrink: 0,
              }}
            />
          )}
          {lineup.coach && (
            <div style={{ fontSize: 30, color: p.muted, lineHeight: 1.2 }}>
              {lang === "en" ? "Coach" : "DT"}: {lineup.coach}
            </div>
          )}
        </div>
        {lineup.credit && (
          <div
            style={{
              fontSize: 22,
              color: p.muted,
              textAlign: "right",
              maxWidth: 480,
              lineHeight: 1.2,
            }}
          >
            {lineup.credit}
          </div>
        )}
      </div>
    </div>
  );
}
