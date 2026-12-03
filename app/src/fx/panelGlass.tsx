// M143: WkGlass for the notch's hover panel (the founder's repos lab: "WkGlass: the hover panel's button and cards"). It
// measures where a part sits in the panel and bends a copy of the panel's own backdrop under it (the notch's black melting
// into the panel's fill, as notch.css draws it). Light: one small displacement map per size, no WebGL, so the panel still
// opens at once. A page cannot see the desktop: over the desktop the glass is macOS's own (shell_traypop.rs).
import { useLayoutEffect, useState, type RefObject } from "react";
import { WkGlass } from "./wkGlass.tsx";

export type Box = { x: number; y: number; w: number; h: number; pw: number; ph: number };

/** Where `part` sits inside the panel `.island-panel`, and the panel's size. Null until laid out. */
export function useBoxIn(part: RefObject<HTMLElement | null>, key: unknown): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useLayoutEffect(() => {
    const el = part.current, panel = el?.closest(".island-panel") as HTMLElement | null;
    if (!el || !panel) return;
    const measure = () => {
      const a = el.getBoundingClientRect(), p = panel.getBoundingClientRect();
      const next = { x: Math.round(a.left - p.left), y: Math.round(a.top - p.top), w: Math.round(a.width), h: Math.round(a.height), pw: Math.round(p.width), ph: Math.round(p.height) };
      setBox((b) => (b && b.x === next.x && b.y === next.y && b.w === next.w && b.h === next.h && b.pw === next.pw && b.ph === next.ph ? b : next));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el); ro?.observe(panel);
    return () => ro?.disconnect();
  }, [part, key]);
  return box;
}

/** The panel's backdrop, the same as what sits behind its parts: the notch's black at the top melting into its fill. */
const Backdrop = ({ w, h }: { w: number; h: number }) => (
  <div style={{ width: w, height: h, background: "linear-gradient(180deg, var(--notch) 0, var(--notch) 22%, color-mix(in srgb, var(--notch) 55%, var(--acc)) 100%)" }} />
);

/** The glass face of a part in the panel: fills the part (absolute, behind its words), bending the backdrop under it. */
export function PanelGlass({ box, r }: { box: Box | null; r: number }) {
  if (!box || box.w < 4 || box.h < 4) return null;
  return <WkGlass className="fx-panel-glass" scene={() => <Backdrop w={box.pw} h={box.ph} />} w={box.w} h={box.h} r={r} x={box.x} y={box.y} strength={28} place="fill" />;
}
