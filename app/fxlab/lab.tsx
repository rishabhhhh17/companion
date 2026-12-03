// M143: a check page for the snapshot tool (repos-lab-handoff/wksnap): the real parts this milestone changed, with the app's
// own stylesheets, each on its own (?only=). Not a page of the app: vite.config.ts never builds it.
import { createRoot } from "react-dom/client";
import "../src/style.css";
import "../src/ui/notch.css";
import "../src/ui/look.css";
import "../src/ui/home.css";
import "../src/ui/system.css";
import "../src/ui/pages.css";
import "../src/ui/glass.css";
import { IslandPanel } from "../src/islandPanel.tsx";
import { initial, reduce, type Model } from "../src/model.ts";
import { EmptyRow, ListGroup, Card } from "../src/ui/parts.tsx";
import { DitherBg, MetalLogo, MovingLight, ReceiptSlip, webglOk } from "../src/fx/lazy.tsx";
import { useEffect, useState } from "react";
import { slipLines } from "../src/fx/slipLines.ts";

const only = new URLSearchParams(location.search).get("only");
const P = "/Users/me/ledgerline";
const atRest = (): Model => [{ type: "auth.status", method: "api_key", source: "keychain" }, { type: "ui.folderShown", project: P }]
  .reduce<Model>((m, e) => reduce(m, e as never), initial());

function Notch() {
  // The island page's own stage: the notch's black shape, the panel shown, at the panel's size (notch.css).
  return <main className="island notch" data-mode="peek" style={{ position: "relative", width: 330, height: 128, background: "#000", borderRadius: "0 0 20px 20px", ["--row" as string]: "32px", ["--core" as string]: "185px" }}>
    <div className="island-shape" style={{ position: "absolute", left: 0, top: 0, width: 330, height: 128, borderRadius: "0 0 20px 20px", background: "var(--notch)" }} />
    <IslandPanel m={atRest()} line="" shown />
  </main>;
}
const steps = [{ label: "Build", status: "passed" }, { label: "Tests", status: "passed" }, { label: "Browser", status: "passed" }, { label: "/checkout opened", status: "passed" }];
const parts: [string, string, JSX.Element][] = [
  ["notch", "The notch's hover panel: the button in WebKit glass", <div style={{ padding: 30, background: "#2a2f3a" }}><Notch /></div>],
  ["about", "About: the mark in liquid chrome", <Card className="set-about"><span className="set-about-icon set-about-mark"><MetalLogo size={64} /></span><span className="set-about-words"><b>Squibby 0.1.0</b></span></Card>],
  ["first", "First run: moving light and the chrome mark", <div className="fx-hero"><MovingLight /><span className="fx-hero-mark"><MetalLogo size={88} /></span></div>],
  ["empty", "An empty state on the dithered background", <ListGroup label="History"><EmptyRow icon="undo" title="Nothing here yet" line="Fixes you make show here, newest first." backdrop={<DitherBg />} /></ListGroup>],
  ["proven", "The proven moment: the receipt as a 3D slip", <div className="fx-proven"><MovingLight tint="proven" /><ReceiptSlip lines={slipLines("Squibby", P, steps)} /></div>],
];
const loaded: string[] = [];
for (const [n, f] of [["slip", () => import("../src/fx/slip.tsx")], ["light", () => import("../src/fx/light.tsx")]] as const) f().then(() => loaded.push(`${n} loaded`), (e) => loaded.push(`${n} failed ${e}`));
function Why() {
  const [t, setT] = useState("");
  const [three, setThree] = useState("");
  useEffect(() => { void import("./three.tsx").then((m) => { const h = document.getElementById("plain3"); if (h) setThree(m.plainThree(h)); }); }, []);
  useEffect(() => { const id = setInterval(() => setT(`webgl: ${webglOk()} | errors: ${((globalThis as { __fxErrors?: string[] }).__fxErrors ?? []).join(" / ") || "none"} | ${loaded.join(", ")}`), 500); return () => clearInterval(id); }, []);
  return <div><p style={{ font: "12px monospace", color: "#f88", margin: 0 }}>{t} | {three}</p><div id="plain3" /></div>;
}
function Lab() {
  return <div style={{ padding: 24, display: "grid", gap: 28, background: "var(--bg)", minHeight: "100vh", color: "var(--fg)", fontFamily: "var(--font)" }}>
    {new URLSearchParams(location.search).has("why") && <Why />}
    {parts.filter(([k]) => !only || k === only).map(([k, t, el]) => <section key={k}><h3 style={{ margin: "0 0 10px", font: "600 14px var(--font)", opacity: .7 }}>{t}</h3>{el}</section>)}
  </div>;
}
document.documentElement.setAttribute("data-theme", "black");
createRoot(document.getElementById("root")!).render(<Lab />);
