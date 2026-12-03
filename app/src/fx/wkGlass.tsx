// M143: a liquid glass that bends inside WebKit, the Mac app's engine (from the founder's repos lab, src/wkglass.tsx, proven
// in a real WKWebView: repos-lab-handoff/wksnap/glass2_c.png). WebKit cannot bend what is behind an element (backdrop-filter:
// url() is Chromium only, which is why liquid-glass-react shows content straight through here), so this draws a copy of the
// scene under the glass and bends that copy with an SVG displacement filter (CSS filter: url(), which WebKit supports).
// Pass it the same content that sits behind it, lined up by `x` and `y` (the glass's place in that content). A web page
// cannot see the desktop or other apps: glass over the desktop stays macOS's own (shell_traypop.rs glass_view).
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";

/** The displacement map: neutral grey in the middle, pushed toward the edges near the rim (the lens bends at its bezel). */
export function edgeMap(w: number, h: number, r: number, bezel: number): string {
  if (typeof document === "undefined" || w < 2 || h < 2) return "";
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d");
  if (!x) return "";
  const img = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const qx = Math.max(Math.abs(i - w / 2) - (w / 2 - r), 0), qy = Math.max(Math.abs(j - h / 2) - (h / 2 - r), 0);
    const inner = Math.min(Math.max(Math.abs(i - w / 2) - (w / 2 - r), Math.abs(j - h / 2) - (h / 2 - r)), 0);
    const d = r - (Math.hypot(qx, qy) + inner);
    const t = Math.max(0, 1 - d / bezel), k = t * t;
    const nx = (i - w / 2) / (w / 2), ny = (j - h / 2) / (h / 2);
    const p = (j * w + i) * 4;
    img.data[p] = 128 - nx * k * 127; img.data[p + 1] = 128 - ny * k * 127; img.data[p + 2] = 128; img.data[p + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL();
}

type Props = {
  /** The content behind the glass, drawn again under it (the same as what really sits there). */
  scene: () => ReactNode;
  w: number; h: number; r?: number;
  /** Where the glass sits in that content, so the copy lines up with the real one. */
  x: number; y: number;
  /** Placed in its parent at x, y (absolute, the lab's way); filling its parent, a part's face, with only the copy shifted by
   *  x, y (fill); or in the flow (inline). */
  place?: "absolute" | "fill" | "inline";
  strength?: number;
  className?: string;
  children?: ReactNode;
};

export function WkGlass({ scene, w, h, r = 28, x, y, place = "absolute", strength = 60, className, children }: Props) {
  const [map, setMap] = useState("");
  // One filter per glass, with an id React keeps stable (no Math.random, so a render is the same every time).
  const id = `wkg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  useEffect(() => setMap(edgeMap(Math.round(w), Math.round(h), r, Math.min(w, h) * 0.32)), [w, h, r]);
  const box: CSSProperties = { position: place === "inline" ? "relative" : "absolute", ...(place === "absolute" ? { left: x, top: y } : place === "fill" ? { left: 0, top: 0 } : {}), width: w, height: h, borderRadius: r, overflow: "hidden", isolation: "isolate",
    boxShadow: "0 10px 30px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(255,255,255,.12), inset 0 0 0 1px rgba(255,255,255,.18)" };
  return (
    <div className={className} style={box} data-wkglass="">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {map ? <feImage href={map} x="0" y="0" width={w} height={h} result="m" preserveAspectRatio="none" /> : null}
        <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="b" />
        <feDisplacementMap in="b" in2="m" scale={strength} xChannelSelector="R" yChannelSelector="G" />
      </filter></svg>
      {/* the copy of the scene, lined up with the real one, then bent */}
      <div aria-hidden="true" style={{ position: "absolute", left: -x, top: -y, filter: map ? `url(#${id}) saturate(1.5) brightness(1.1)` : "blur(8px)", transform: "translateZ(0)", pointerEvents: "none" }}>{scene()}</div>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(255,255,255,.18),rgba(20,22,30,.18) 45%,rgba(20,22,30,.28))", pointerEvents: "none" }} />
      <div style={{ position: "relative", height: "100%" }}>{children}</div>
    </div>
  );
}
