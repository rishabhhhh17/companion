// M143: the pixel look made by a shader (paper-design/shaders Dithering), behind empty states, in the app's own colours
// (the page's background and a quiet ink, read from tokens.css). Still with Reduce Motion.
import { Dithering } from "@paper-design/shaders-react";
import { token, useStill } from "./still.ts";

export default function DitherBg() {
  const still = useStill();
  return <Dithering colorBack={token("--bg", "#111111")} colorFront={token("--surface-1", "#171717")} shape="warp" type="8x8" size={2}
    speed={still ? 0 : 0.4} style={{ position: "absolute", inset: 0 }} />;
}
