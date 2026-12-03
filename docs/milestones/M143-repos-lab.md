# M143: the founder's repos lab in the app

The founder, 3 Dec 2026: "Follow the instructions in repos-lab-handoff/PROMPT-FOR-ANTIGRAVITY.md exactly." Branch
`m143/repos-lab` (on `m142/notch-hover`). Not committed or merged until the founder says.

## What went where

| Library (exact version) | Where | File |
|---|---|---|
| paper-design/shaders 0.0.84, LiquidMetal | The mark in liquid chrome: About, and first run | `app/src/fx/metal.tsx` |
| paper-design/shaders 0.0.84, Dithering | Empty states (History, Today), in the page's own greys | `app/src/fx/dither.tsx` |
| ruucm/shadergradient 2.4.20 (+ three-stdlib 2.36.1, camera-controls 3.1.2) | Moving light: first run, and the proven moment only | `app/src/fx/light.tsx` |
| react-three-fiber 9.8.2, drei 10.7.9, three 0.181.0 | The receipt as a 3D slip, on a proven result only | `app/src/fx/slip.tsx` |
| WkGlass (the lab's `src/wkglass.tsx`) | The notch hover panel's button | `app/src/fx/wkGlass.tsx`, `app/src/fx/panelGlass.tsx` |

- liquid-glass-react is not used: it does not bend in WebKit (the lab's `wksnap/lib_c.png`).
- Glass over the desktop stays macOS's own (`shell_traypop.rs`).
- Every heavy part is a dynamic import (`app/src/fx/lazy.tsx`). The notch panel imports none of them.
- Without WebGL, a part shows its plain fallback. With Reduce Motion, each one renders a still frame.
- Licences: Apache-2.0 (Paper) and MIT (the rest). `app/ACKNOWLEDGEMENTS.txt` is regenerated.

## Proof in WebKit

`wksnap/snap` (built from the lab) snapshots `app/fxlab.html`, a check page that draws the real changed parts with the
app's own stylesheets. It is never built into the app.

The lab's tool keeps its window off screen, where WebKit pauses animation frames. So three.js parts (ShaderGradient and
the slip) came out blank there, although they draw. A copy of the tool with its window on screen at 2% opacity shows them.

## Still to do

- WkGlass on Home's cards, which the prompt lists after the hover panel.
- A look at the real app on the founder's Mac.
