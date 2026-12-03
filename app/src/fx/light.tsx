// M143: slow moving light (ruucm/shadergradient), for first run and the proven moment only, in the page's black, the app's
// accent and its own ink. It needs lazyLoad={false} and control="props", or it draws nothing. Still with Reduce Motion.
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";
import { token, useStill } from "./still.ts";

export default function MovingLight({ tint = "accent" }: { tint?: "accent" | "proven" }) {
  const still = useStill();
  const mid = tint === "proven" ? token("--ok", "#34D399") : token("--acc", "#2F6FE4");
  return (
    <ShaderGradientCanvas style={{ position: "absolute", inset: 0 }} pixelDensity={1} fov={45} lazyLoad={false} pointerEvents="none">
      {/* A flat plane, so it fills a wide box with no edge showing (the water plane left its edge in view, M143's first
          WebKit snapshot), no grain, and a quiet brightness: light, not noise. */}
      <ShaderGradient control="props" type="plane" animate={still ? "off" : "on"} uSpeed={0.15} uStrength={2.4} uDensity={1.1} uFrequency={5.5}
        uAmplitude={1} color1={token("--bg", "#111111")} color2={mid} color3={token("--bg", "#111111")} grain="off" brightness={0.9} cDistance={1.2}
        cPolarAngle={90} cAzimuthAngle={180} positionX={0} positionY={0} rotationX={0} rotationY={0} rotationZ={0} lightType="3d" envPreset="city" reflection={0.1} />
    </ShaderGradientCanvas>
  );
}
