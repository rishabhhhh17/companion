// M131: one measurement suite, one numbers file. Runs every FREE measurement (no model, no money) and writes
// docs/metrics/metrics.json: every number with its sample size, date, the command that made it and the code version, so
// the website can say only what was measured (site-src-r78/_tools/check-claims.mjs reads this file).
// Paid runs (the real model) are separate and recorded under docs/metrics/runs/ with their own cost.
//
// Run: cd runner && bun run scripts/measure-all.ts [--test-log <a green scripts/test-all.sh log>] [--quick]
import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const OUT = join(ROOT, "docs/metrics");
const tmp = join(OUT, ".tmp");
mkdirSync(tmp, { recursive: true });
const now = new Date().toISOString();
const commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim();
const dirty = execSync("git status --porcelain", { cwd: ROOT }).toString().trim() !== "";

type Metric = { value: number | string | boolean; sample?: number; unit?: string; date: string; command: string; note?: string };
const metrics: Record<string, Metric> = {};
const put = (key: string, m: Omit<Metric, "date">) => { metrics[key] = { ...m, date: now }; };
const run = (cmd: string, cwd: string, env: Record<string, string> = {}) => spawnSync("sh", ["-c", cmd], { cwd, env: { ...process.env, ...env }, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const say = (s: string) => process.stderr.write(`${s}\n`);

// 1. Speed budgets (M110): the notch and Home in a headless browser, the done signal, idle CPU and memory.
say("speed…");
const speedFile = join(tmp, "speed.json");
const sp = run("sh scripts/m110-speed.sh", ROOT, { SPEED_JSON: speedFile });
if (existsSync(speedFile)) {
  const s = JSON.parse(readFileSync(speedFile, "utf8")) as { sample: Record<string, number>; ok: boolean };
  for (const [k, v] of Object.entries(s.sample)) put(`speed.${k}`, { value: Math.round(v * 10) / 10, unit: k.endsWith("Pct") ? "%" : k.endsWith("Mb") ? "MB" : "ms", sample: 1, command: "sh scripts/m110-speed.sh", note: "the built pages in a headless browser with a stand in shell; not the signed app" });
  put("speed.allWithinBudget", { value: s.ok, command: "sh scripts/m110-speed.sh" });
} else put("speed.allWithinBudget", { value: false, command: "sh scripts/m110-speed.sh", note: `did not run: ${sp.stderr.slice(-200)}` });

// 2. The done check on planted cases (real engine, real hidden browser where installed, stand in AI).
say("done check…");
const dcFile = join(tmp, "done-check.json");
run(`bun run scripts/measure-done-check.ts --out ${dcFile}`, join(ROOT, "runner"));
if (existsSync(dcFile)) {
  const d = JSON.parse(readFileSync(dcFile, "utf8")) as { broken: { n: number; caught: number; falseProven: number }; good: { n: number; provenOrHonest: number; falseAlarm: number }; skipped: number; rows: { rungMs: Record<string, number> }[] };
  const cmd = "cd runner && bun run scripts/measure-done-check.ts";
  put("doneCheck.brokenCaught", { value: d.broken.caught, sample: d.broken.n, command: cmd, note: "planted broken changes that were not called proven" });
  put("doneCheck.falseProven", { value: d.broken.falseProven, sample: d.broken.n, command: cmd, note: "planted broken changes that were called proven" });
  put("doneCheck.falseAlarm", { value: d.good.falseAlarm, sample: d.good.n, command: cmd, note: "planted good changes that were called broken" });
  put("doneCheck.skipped", { value: d.skipped, command: cmd, note: "cases that need the hidden browser, when it is not installed" });
  const rungs = new Map<string, number[]>();
  for (const r of d.rows) for (const [k, v] of Object.entries(r.rungMs)) rungs.set(k, [...(rungs.get(k) ?? []), v]);
  for (const [k, xs] of rungs) { const s = [...xs].sort((a, b) => a - b); put(`doneCheck.medianMs.${k}`, { value: s[Math.floor(s.length / 2)]!, unit: "ms", sample: s.length, command: cmd, note: "small made up projects on this Mac" }); }
}

// 3. Simulated testers (M129) and command coverage.
say("simulated testers…");
const sim = run("bun test test/sim/ 2>&1", join(ROOT, "runner"));
const passN = Number(/(\d+) pass/.exec(sim.stdout + sim.stderr)?.[1] ?? 0), failN = Number(/(\d+) fail/.exec(sim.stdout + sim.stderr)?.[1] ?? 0);
put("sim.journeysPassed", { value: passN, sample: passN + failN, command: "cd runner && bun test test/sim/" });
const commands = Object.keys((JSON.parse(readFileSync(join(ROOT, "protocol/commands.json"), "utf8")) as { commands: object }).commands).length;
put("sim.commandsWalked", { value: failN === 0 ? commands : "see coverage test", sample: commands, command: "cd runner && bun test test/sim/coverage.test.ts" });

// 4. Facts read from the code (counts that the site states).
const tools = (() => { const d = JSON.parse(readFileSync(join(ROOT, "protocol/aitools.json"), "utf8")); return (d.tools ?? d).length as number; })();
put("product.aiToolsConnectable", { value: tools, command: "protocol/aitools.json", note: "tools Squibby can connect to; not all are tried on a real Mac" });
const settingsN = (JSON.parse(readFileSync(join(ROOT, "protocol/settings.json"), "utf8")) as { settings: unknown[] }).settings.length;
put("product.settings", { value: settingsN, command: "protocol/settings.json" });
put("product.protocolCommands", { value: commands, command: "protocol/commands.json" });

// 5. Test counts from a green full run (scripts/test-all.sh), when given.
const logAt = process.argv.indexOf("--test-log");
if (logAt > 0) {
  const log = readFileSync(process.argv[logAt + 1]!, "utf8");
  let suite = "", total = 0;
  for (const line of log.split("\n")) {
    const head = /^== ([^(]+)/.exec(line); if (head) suite = head[1]!.trim();
    const bun = /^ (\d+) pass$/.exec(line), rust = /test result: ok\. (\d+) passed/.exec(line);
    const n = Number(bun?.[1] ?? rust?.[1] ?? 0);
    if (n && suite) { put(`tests.${suite.replace(/[^a-z]+/gi, "_").replace(/_+$/, "")}`, { value: n, command: "sh scripts/test-all.sh" }); total += n; }
  }
  if (total) put("tests.total", { value: total, command: "sh scripts/test-all.sh", note: /All suites passed/.test(log) ? "every suite passed" : "NOT a green run" });
}

// 6. The latest saved paid eval results (the real model; dates and costs as recorded).
for (const set of readdirSync(join(ROOT, "evals"))) {
  const dir = join(ROOT, "evals", set, "results");
  if (!existsSync(dir)) continue;
  const last = readdirSync(dir).filter((f) => f.endsWith("-spend.json")).sort().at(-1);
  if (last) put(`paidEval.${set}.lastRun`, { value: last.slice(0, 10), command: `bun run evals/${set}/run.ts --spend`, note: `evals/${set}/results/${last}` });
}

const doc = { measured: now, commit, dirty, metrics };
writeFileSync(join(OUT, "metrics.json"), JSON.stringify(doc, null, 2) + "\n");
console.log(`wrote docs/metrics/metrics.json: ${Object.keys(metrics).length} numbers at ${commit}${dirty ? " (uncommitted changes)" : ""}`);
