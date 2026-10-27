import { useEffect, useRef, useState, type Ref } from "react"
import { CANVAS_W, canvasHeight, type LineupData } from "@/lib/lineup"
import LineupGraphic from "./LineupGraphic"

export default function ScaledLineup({
  lineup,
  graphicRef,
  lang = "es",
}: {
  lineup: LineupData
  graphicRef?: Ref<HTMLDivElement>
  lang?: "es" | "en"
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.35)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const update = () => setScale(Math.min(1, el.clientWidth / CANVAS_W))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const height = canvasHeight(lineup.format)

  return (
    <div ref={boxRef} className="w-full overflow-hidden" style={{ height: height * scale }}>
      <div
        style={{
          width: CANVAS_W,
          height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <LineupGraphic lineup={lineup} rootRef={graphicRef} lang={lang} />
      </div>
    </div>
  )
}