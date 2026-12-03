// M143: the mark in liquid chrome (paper-design/shaders LiquidMetal), for About and first run. Loaded only when shown
// (fx/lazy.tsx). The image must have a fixed size (public/fx/logo.svg has width and height). Still with Reduce Motion.
import { LiquidMetal } from "@paper-design/shaders-react";
import { useStill } from "./still.ts";

export default function MetalLogo({ size }: { size: number }) {
  const still = useStill();
  return <LiquidMetal image="./fx/logo.svg" colorBack="#00000000" colorTint="#ffffff" repetition={2} softness={0.1} shiftRed={0.3} shiftBlue={0.3}
    distortion={0.07} contour={0.4} angle={70} speed={still ? 0 : 1} scale={0.6} style={{ width: size, height: size }} />;
}
