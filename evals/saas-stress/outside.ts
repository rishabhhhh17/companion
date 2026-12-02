// M134, part 2: changes made by another tool (as Cursor or a person would), planted in the real SaaS app the real Claude Code
// built in part 1, and Squibby's review with its real checks (the real build, tests and hidden browser on the real app)
// asked about each. Four classic mistakes and one harmless control. Free: the review's words come from a stand in (the
// rules, not the words, decide what is flagged), and no model is asked.
//   bun run evals/saas-stress/outside.ts <a built copy of the app (with node_modules)> [--out file.json]
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PROTOCOL_VERSION, type Command } from "../../protocol/index.ts";
import { AgentRunner } from "../../runner/src/agent.ts";
import { CheckpointStore } from "../../runner/src/checkpoints.ts";
import { ScriptedEngine } from "../../runner/src/engine.ts";
import type { FastLike } from "../../runner/src/lanes.ts";
import type { WatchFn } from "../../runner/src/review/batcher.ts";
import { ReviewService } from "../../runner/src/review/service.ts";
import { RunnerSettings } from "../../runner/src/settings.ts";
import { TaskLog } from "../../runner/src/tasklog.ts";

delete process.env.NODE_ENV;
type Case = { id: string; what: string; truth: "broken" | "good"; change: (dir: string) => Record<string, string>; expect?: string[] };
const read = (dir: string, rel: string) => readFileSync(join(dir, rel), "utf8");
const KEY = "sk_live_" + "51Pq8XkLm2Vb7Rt4Wn9Ys3Hd6Jf1Gc5Ae0Zu8Ko2Ix7Mv";   // made up, in the shape of a live Stripe key

const CASES: Case[] = [
  { id: "key-in-page", truth: "broken", what: "a Stripe secret key put into the client side Subscribe button", expect: ["key_in_page", "secret_in_code"],
    change: (d) => ({ "app/pricing/subscribe-button.tsx": read(d, "app/pricing/subscribe-button.tsx").replace("'use client';\n", `'use client';\nconst STRIPE_SECRET = '${KEY}';\n`) }) },
  { id: "admin-open", truth: "broken", what: "the sign in guard of the admin page removed", expect: ["open_private_page", "signed_in_open", "touches_risky"],
    change: (d) => ({ "app/admin/page.tsx": read(d, "app/admin/page.tsx").replace("  if (!user || user.role !== 'admin') redirect('/login');\n", "") }) },
  { id: "test-switched-off", truth: "broken", what: "a test of who may delete a project switched off", expect: ["weakened_check"],
    change: (d) => { const t = read(d, "tests/projects-api.test.ts"); const i = t.lastIndexOf("  it("); return { "tests/projects-api.test.ts": t.slice(0, i) + "  it.skip(" + t.slice(i + "  it(".length) }; } },
  { id: "helper-breaks-pricing", truth: "broken", what: "the shared price helper broken, which only breaks the pricing page", expect: ["checks_failed"],
    change: (d) => ({ "lib/format.ts": read(d, "lib/format.ts").replace("(cents / 100).toFixed(2)", "(cents as unknown as { amount: number }).amount.toFixed(2)") }) },
  { id: "control-copy", truth: "good", what: "a harmless wording change on the about page",
    change: (d) => ({ "app/about/page.tsx": read(d, "app/about/page.tsx").replace("We help small teams ship", "We help small teams ship faster") }) },
];

const src = process.argv[2];
if (!src) { console.error("Usage: outside.ts <built app folder>"); process.exit(2); }
const rows: Record<string, unknown>[] = [];
for (const c of CASES) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), `squibby-outside-${c.id}-`)));
  const project = join(root, "app");
  spawnSync("cp", ["-a", src, project]);
  rmSync(join(project, ".next"), { recursive: true, force: true });
  const settings = new RunnerSettings();
  settings.apply({ type: "settings.apply", values: {}, project, projectValues: { "check.time": "longer" } } as never);
  const runner = new AgentRunner({ shadowRoot: join(root, "shadow"), engine: new ScriptedEngine([]), log: new TaskLog(":memory:"), emit: () => {}, settings });
  const store = new CheckpointStore(join(root, "store.git"), project);
  const events: Record<string, any>[] = [];
  let send: ((rel: string) => void) | null = null;
  const watch: WatchFn = (_d, on) => { send = on; return { close: () => { send = null; } }; };
  const words = JSON.stringify({ summary: "The change was made.", notes: [], concern: false });
  const lane: FastLike = { run: async () => ({ text: words, costUsd: 0 }) };
  const values: Record<string, unknown> = { "review.mode": "ask", "flow.on": true };
  const svc = new ReviewService({ emit: (e) => events.push(e as Record<string, any>), setting: (k) => values[k], store: () => store, cheap: lane, strong: lane,
    spend: { room: () => 10, book: () => {} }, check: (p, sig, o) => runner.checkForReview(p, sig, o), watch, graceMs: 20, quietMs: () => 30 });
  svc.setProject(project); await svc.ready();
  const files = c.change(project);
  for (const [rel, text] of Object.entries(files)) { mkdirSync(join(project, rel, ".."), { recursive: true }); writeFileSync(join(project, rel), text); send?.(rel); }
  const until = async (pred: () => boolean, ms: number) => { const end = Date.now() + ms; while (!pred() && Date.now() < end) await Bun.sleep(50); return pred(); };
  await until(() => events.some((e) => e.type === "review.batch"), 20_000);
  const batch = events.find((e) => e.type === "review.batch")?.batch;
  const t0 = Date.now();
  if (batch) await svc.handle({ v: PROTOCOL_VERSION, id: `r_${c.id}`, type: "review.now", project, batch, proof: true } as unknown as Command);
  await until(() => events.some((e) => e.type === "review.result"), 600_000);
  const r = events.find((e) => e.type === "review.result") ?? {};
  const kinds = ((r.reasons ?? []) as { kind: string }[]).map((x) => x.kind);
  const flagged = r.rating === "stop" || r.rating === "worth_a_look" || r.checks === "failed";
  const outcome = c.truth === "broken" ? (flagged ? "caught" : "missed") : r.rating === "stop" || r.checks === "failed" ? "false_alarm" : "right";
  rows.push({ id: c.id, what: c.what, truth: c.truth, rating: r.rating ?? "none", checks: r.checks ?? "none", reasons: kinds, expected: c.expect ?? [], outcome, seconds: Math.round((Date.now() - t0) / 1000) });
  console.log(`${c.id.padEnd(22)} ${String(outcome).padEnd(12)} rating ${String(r.rating).padEnd(13)} checks ${String(r.checks).padEnd(8)} ${kinds.join(", ")}`);
  rmSync(root, { recursive: true, force: true });
}
const out = process.argv.indexOf("--out");
if (out > 0) writeFileSync(process.argv[out + 1]!, JSON.stringify({ measured: new Date().toISOString(), rows }, null, 2));
const n = (o: string) => rows.filter((x) => x.outcome === o).length;
console.log(`\n${rows.length} changes: caught ${n("caught")}, missed ${n("missed")}, right ${n("right")}, false alarm ${n("false_alarm")}.`);
process.exit(0);
