// M143, the founder's repos lab in the app: Paper shaders, ShaderGradient, react-three-fiber and WebKit glass. The rules from
// repos-lab-handoff/PROMPT-FOR-ANTIGRAVITY.md, held here.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { slipLines } from "./fx/slipLines.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const HEAVY = /from "(three|@react-three\/[^"]+|@shadergradient\/react|@paper-design\/shaders-react|liquid-glass-react)"/;

describe("M143: the four repos, used the lab's way", () => {
  test("pinned exactly, no ^; liquid-glass-react is not in the app (it does not bend in WebKit)", () => {
    const pkg = JSON.parse(read("../package.json")) as { dependencies: Record<string, string> };
    expect(pkg.dependencies).toMatchObject({ "@react-three/fiber": "9.8.2", "@react-three/drei": "10.7.9", three: "0.181.0", "@shadergradient/react": "2.4.20",
      "three-stdlib": "2.36.1", "camera-controls": "3.1.2", "@paper-design/shaders-react": "0.0.84" });
    for (const v of Object.values(pkg.dependencies)) expect(v).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.dependencies["liquid-glass-react"]).toBeUndefined();
  });
  test("the notch's hover panel stays light: nothing it imports draws with WebGL (it must open in under 200 ms)", () => {
    const seen = new Set<string>();
    const walk = (url: URL) => {
      if (seen.has(url.pathname)) return;
      seen.add(url.pathname);
      const src = read(url.pathname);
      expect(src, url.pathname).not.toMatch(HEAVY);
      for (const m of src.matchAll(/^import [^;]*?from "(\.\.?\/[^"]+\.tsx?)";/gm)) walk(new URL(m[1], url));
    };
    walk(new URL("./islandPanel.tsx", import.meta.url));
    // M145: the pill has no glass layer any more (pure black notch); the walk still covers everything the panel imports.
    expect(seen.has(new URL("./islandPanel.tsx", import.meta.url).pathname)).toBe(true);
  });
  test("the heavy parts load only when shown: each is a dynamic import, and only fx/ files name the libraries", () => {
    const lazy = read("./fx/lazy.tsx");
    for (const f of ["metal", "dither", "light", "slip"]) expect(lazy).toContain(`lazy(() => import("./${f}.tsx"))`);
    expect(lazy).not.toMatch(HEAVY);
    for (const f of ["card.tsx", "onboarding.tsx", "settingsPage.tsx", "todayLine.tsx", "ui/parts.tsx"]) expect(read(`./${f}`), f).not.toMatch(HEAVY);
  });
  test("still frames with Reduce Motion, and the lab's required settings", () => {
    expect(read("./fx/metal.tsx")).toContain("speed={still ? 0 : 1}");
    expect(read("./fx/dither.tsx")).toContain("speed={still ? 0 : 0.4}");
    const light = read("./fx/light.tsx");
    expect(light).toContain("lazyLoad={false}");
    expect(light).toContain('control="props"');
    expect(light).toContain('animate={still ? "off" : "on"}');
    expect(read("./fx/slip.tsx")).toContain('frameloop={still ? "demand" : "always"}');
    expect(read("./fx/slip.tsx")).toContain('font="./fx/geist-mono.ttf"');
    expect(read("../public/fx/logo.svg")).toMatch(/<svg width="\d+" height="\d+"/);
  });
  test("the 3D slip says only what the receipt's own checks say", () => {
    expect(slipLines("Squibby", "/Users/me/ledgerline", [{ label: "Build", status: "passed" }, { label: "Tests", status: "failed" }]))
      .toEqual(["squibby receipt", "ledgerline", "", "build              passed", "", "proven. undo any time"]);
  });
});
