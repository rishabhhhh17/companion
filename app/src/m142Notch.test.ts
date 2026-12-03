// M142, the notch hover made fast, glass and about the project (docs/milestones/M142-notch-hover.md). The founder, 3 Dec
// 2026: "It just should be some greeting and the CTA should be in the middle", and "when I'm in a project and it's working,
// then when I hover over it, something relevant to the project should come".
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { initial, type Model } from "./model.ts";
import { hoverGreetingAt, hoverJob, hoverProjectHint } from "./notchMinimal.ts";
import { S } from "./strings.ts";

const P = "/Users/me/ledgerline";
const m = (o: Partial<Model> = {}): Model => ({ ...initial(), runnerUp: true, connected: "api_key", folder: P, ...o });
const at = (h: number) => new Date(2026, 11, 3, h, 5).getTime();
const css = readFileSync(new URL("./ui/notch.css", import.meta.url), "utf8");

describe("M142: the greeting says the time of day", () => {
  test("morning, afternoon and evening, with the typed first name in lowercase, or alone", () => {
    expect(hoverGreetingAt("Rishabh", undefined, at(9))).toBe("good morning, rishabh");
    expect(hoverGreetingAt("Rishabh", undefined, at(14))).toBe("good afternoon, rishabh");
    expect(hoverGreetingAt("Rishabh", undefined, at(20))).toBe("good evening, rishabh");
    // M145: late at night a plain hey, never "evening" at 2 AM.
    expect(hoverGreetingAt("", undefined, at(2))).toBe("hey there");
    expect(hoverGreetingAt("Rishabh", undefined, at(23))).toBe("hey rishabh");
  });
  test("the person's own greeting (notch.greet) still wins", () => {
    expect(hoverGreetingAt("Rishabh", "Yo", at(9))).toBe("yo");
  });
});

describe("M142: a task at work says what it is doing in which project", () => {
  test("the step word and the project, then the task's own words", () => {
    const busy = m({ character: "working", task: { id: "t1", project: P, prompt: "Make the signup button work", lines: [], files: [] } as unknown as Model["task"] });
    expect(hoverJob(busy, "Make the signup button work")).toEqual({ head: "Finding in ledgerline", hint: "Make the signup button work" });
    const checking = { ...busy, character: "checking" as const };
    expect(hoverJob(checking, "Make the signup button work").head).toBe("Checking in ledgerline");
  });
  test("a step of a plan says which step", () => {
    const busy = m({ character: "working", drive: { index: 1, total: 4, title: "Add the pricing page", status: "running" } as unknown as Model["drive"], task: { id: "t1", project: P, prompt: "x", lines: [], files: [] } as unknown as Model["task"] });
    expect(hoverJob(busy, "Add the pricing page").hint).toBe("Step 2 of 4: Add the pricing page");
  });
});

describe("M142: with nothing new, the line under the greeting is about the project", () => {
  test("the project's own status line, or the key for being stuck with no project", () => {
    expect(hoverProjectHint(m(), Date.now())).toBe(S.home.notchNotChecked("ledgerline"));
    expect(hoverProjectHint(m({ folder: null }), Date.now())).toBeNull();
  });
});

describe("M142: the one button sits in the middle", () => {
  test("the pill spans the panel and is centred, alone: no Open Home icon beside it (HeyClicky's one action)", () => {
    expect(css).toMatch(/\.island-panel\[data-layout\] button\.nb-pill \{ grid-column: 1 \/ -1; grid-row: 3; justify-self: center;/);
    expect(readFileSync(new URL("./islandPanel.tsx", import.meta.url), "utf8")).not.toContain('className="nb-open"');
  });
  test("the glass pill keeps the approved lavender and glow (the pill's own rule), the glass part see through over it", () => {
    expect(css).toContain(".island-panel button.nb-pill[data-glass] > .fx-panel-glass { z-index: 0; opacity: .16; pointer-events: none; }");
    expect(css).not.toMatch(/nb-pill\[data-glass\] \{[^}]*background: transparent/);
    expect(css).toMatch(/button\.nb-pill > \.nb-pill-words, \.island-panel button\.nb-pill > \.nb-dot \{ position: relative; z-index: 2;/);
  });
});

describe("M142: the hover panel is glass from its first frame", () => {
  test("the shell lays its glass under the panel in the same step as the panel's frame, made once at launch, gone at once on a close", () => {
    const main = readFileSync(new URL("../src-tauri/src/main.rs", import.meta.url), "utf8");
    const fx = readFileSync(new URL("../src-tauri/src/shell_traypop.rs", import.meta.url), "utf8");
    expect(main).toContain("island_glass_make(mtm, &island);");
    expect(main).toMatch(/island_glass_sync\(mode, kind, \(f\[2\], f\[3\]\)\);\n    if moved \{ log\("island_placed"/);
    expect(fx).toContain('if !on { v.setHidden(true); v.setAlphaValue(0.0); return; }');
    expect(fx).toContain("accessibilityDisplayShouldReduceTransparency()");
    expect(fx).toContain('setting_now("look.material") != json!("classic")');
  });
  test("the page lets it show under the notch's own black only while the shell says it is there", () => {
    const tsx = readFileSync(new URL("./island.tsx", import.meta.url), "utf8");
    expect(tsx).toContain('listen("island-glass"');
    expect(tsx).toContain('data-glass={glass ? "" : undefined}');
    expect(css).toContain('.island[data-glass]:is([data-mode="peek"], [data-mode="wingsPeek"]) .island-shape { background: linear-gradient(to bottom, var(--notch) 0, var(--notch) var(--row), transparent');
  });
});

describe("M142: Home is never bare see through while its glass arrives", () => {
  const fx = readFileSync(new URL("../src-tauri/src/shell_traypop.rs", import.meta.url), "utf8");
  test("the blur waits once per open (a height change while it opens no longer starts the wait again, so it always arrives)", () => {
    expect(fx).toContain("if !fresh || HOME_FX_PENDING.swap(true, Ordering::SeqCst) { return; }");
    expect(fx).toMatch(/let hide = \|\| \{\n\s+HOME_FX_GEN\.fetch_add\(1, Ordering::SeqCst\);\n\s+HOME_FX_PENDING\.store\(false, Ordering::SeqCst\);/);
  });
  // M145 (the founder, 4 Dec 2026: pure black): Home under the notch never fades into glass, and macOS's glass is never laid
  // under it or under the notch's panel.
  test("M145: the shape stays black, and neither Home nor the notch's panel gets macOS's glass", () => {
    const glass = readFileSync(new URL("./ui/glass.css", import.meta.url), "utf8");
    expect(glass).not.toMatch(/\.hs > span \{ opacity: 0/);
    expect(fx).toContain('let glass = false && setting_now("look.material")');
    expect(fx).toContain('let on = false && out && clear');
  });
});

describe("M142: Home's glass sits exactly under what the page drew", () => {
  const fx = readFileSync(new URL("../src-tauri/src/shell_traypop.rs", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src-tauri/src/main.rs", import.meta.url), "utf8");
  const stage = readFileSync(new URL("./homeStage.tsx", import.meta.url), "utf8");
  test("the page tells the shell its body's real rect once open; only Home's own page may, and only a sane rect", () => {
    expect(stage).toContain('void invoke("home_body", { x: r.left, y: r.top, w: r.width, h: r.height })');
    expect(stage).toContain('<div className="home-frame" ref={frame}');
    expect(main).toContain('fn home_body(window: tauri::WebviewWindow, x: f64, y: f64, w: f64, h: f64) {\n    if window.label() != "card" { return; }');
    expect(main).toContain("home_geom, home_body, home_folded,");
  });
  test("the glass uses that rect when there is one, and forgets it when Home goes", () => {
    expect(fx).toContain("Some(r) => NSRect::new(NSPoint::new(r[0], win[3] - r[1] - r[3]), NSSize::new(r[2], r[3])),");
    expect(fx).toMatch(/HOME_FX_PENDING\.store\(false, Ordering::SeqCst\);\n\s+\*HOME_BODY_PAGE\.lock\(\)\.unwrap_or_else\(\|e\| e\.into_inner\(\)\) = None;/);
  });
  test("the notch's glass is deeper than the menu bar's", () => {
    const tint = Number(/const ISLAND_TINT: f64 = ([\d.]+);/.exec(fx)![1]), menu = Number(/const LIQUID_TINT: f64 = ([\d.]+);/.exec(fx)![1]);
    expect(tint).toBeGreaterThan(menu);
  });
});
