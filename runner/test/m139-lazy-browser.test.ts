// M139 speed pass: the engine never loads the browser library (playwright-core, about 75 MB) when it starts, only the first
// time something opens a browser (src/proof/chromium.ts).
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "../src/proof/chromium.ts";

const SRC = join(import.meta.dir, "..", "src");
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : []; });

describe("the browser library loads on first use", () => {
  test("no engine file imports playwright-core at start; only proof/chromium.ts loads it, with import() (type only uses do not count)", () => {
    const eager = files(SRC).filter((f) => /^\s*import\s+(?!type\b)[^;]*from\s+["']playwright(-core)?["']/m.test(readFileSync(f, "utf8")));
    expect(eager).toEqual([]);
    const loaders = files(SRC).filter((f) => /(?<!typeof )(?<!: )import\(["']playwright-core["']\)(?!\.[A-Z])/.test(readFileSync(f, "utf8")));
    expect(loaders.map((f) => f.slice(SRC.length + 1))).toEqual(["proof/chromium.ts"]);
  });
  test("chromium() gives Playwright's chromium, the same one each time", async () => {
    const a = await chromium(), b = await chromium();
    expect(typeof a.launch).toBe("function");
    expect(a).toBe(b);
  });
  test("starting the engine's main module does not load it (checked in a fresh Bun)", async () => {
    const probe = `const before = Object.keys(require.cache).length; await import(${JSON.stringify(join(SRC, "proof", "browser.ts"))}); await import(${JSON.stringify(join(SRC, "ship", "card.ts"))});
      console.log(Object.keys(require.cache).some((k) => k.includes("/playwright-core/")) ? "loaded" : "not loaded");`;
    const r = Bun.spawnSync([process.execPath, "-e", probe], { cwd: join(import.meta.dir, "..") });
    expect(r.stdout.toString().trim()).toBe("not loaded");
  });
});
