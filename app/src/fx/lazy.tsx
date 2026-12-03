// M143: the four effects, each loaded only when its part is shown (a dynamic import), so the first open of any page pays
// nothing for WebGL. Until it has loaded, or when it cannot draw (no WebGL), the plain fallback stays: never a failure line.
// Never used in the notch's hover panel (it must open in under 200 ms): there only the light WkGlass (fx/wkGlass.tsx).
import { Component, lazy, Suspense, type ReactNode } from "react";
import "../ui/fx.css";

const Metal = lazy(() => import("./metal.tsx"));
const Dither = lazy(() => import("./dither.tsx"));
const Light = lazy(() => import("./light.tsx"));
const Slip = lazy(() => import("./slip.tsx"));

/** An effect that fails to draw leaves its fallback, quietly (decoration only; the words are always in the page). */
class FxBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  /** Kept for the check page only (fxlab): what failed, never shown in the app. */
  componentDidCatch(e: unknown) { try { ((globalThis as { __fxErrors?: string[] }).__fxErrors ??= []).push(String(e)); } catch { /* nothing */ } }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
/** Whether this page can draw WebGL at all. Paper's shaders throw outside React's drawing when it cannot (an error boundary
 *  never sees it), so no effect is even loaded without it. Asked once per page. */
let gl: boolean | null = null;
export function webglOk(): boolean {
  if (gl !== null) return gl;
  try {
    const c = typeof document === "undefined" ? null : document.createElement("canvas");
    gl = !!c && !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch { gl = false; }
  return gl;
}
const fx = (node: ReactNode, fallback: ReactNode = null) => (webglOk() ? <FxBoundary fallback={fallback}><Suspense fallback={fallback}>{node}</Suspense></FxBoundary> : fallback);

/** The mark in liquid chrome; the plain mark until it loads. */
export const MetalLogo = ({ size }: { size: number }) => fx(<Metal size={size} />, <img src="./fx/logo.svg" width={size} height={size} alt="" />);
/** A dithered background for an empty state (absolute, behind its words). */
export const DitherBg = () => fx(<Dither />);
/** Slow moving light (absolute, behind its words). */
export const MovingLight = ({ tint }: { tint?: "accent" | "proven" }) => fx(<Light tint={tint} />);
/** The receipt as a 3D slip (absolute, fills its box). */
export const ReceiptSlip = ({ lines }: { lines: string[] }) => fx(<Slip lines={lines} />);
