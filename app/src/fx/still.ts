// M143: whether the effects should hold still now (the Mac's Reduce Motion, or Companion's own Motion setting). The shaders
// and the 3D receipt render one still frame then (speed 0, animate off, frameloop "demand").
import { useEffect, useState } from "react";
import { reducedMotion, watchReducedMotion } from "../motion.ts";

export function useStill(): boolean {
  const [still, setStill] = useState(reducedMotion);
  useEffect(() => watchReducedMotion(setStill), []);
  return still;
}

/** A colour token as the page has it now (ui/tokens.css), so the shaders keep the app's own colours, never new ones. */
export function token(name: string, fallback: string): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  } catch { return fallback; }
}
