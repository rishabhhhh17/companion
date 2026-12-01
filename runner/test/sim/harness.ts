// M129 (docs/milestones/M129-simulation-testers.md): simulated testers. A persona walks a real journey through the real
// engine (AgentRunner, the real proof ladder, real checkpoints) with a stand in model (ScriptedEngine), on a fixture
// project in a temporary folder. What it checks is what the person would see: the events folded through the page's own
// model (app/src/model.ts reduce), the receipt's verdict, the notch's job cards and the approval card's words. No model
// spend, no network, never the person's real projects.
//
// Every journey also gets the checks below for free (expectFair): no "proven" without a passed check, an Undo for every
// receipt that changed files, plain words, and no screen left running.
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { AgentRunner } from "../../src/agent.ts";
import { ScriptedEngine, type Step } from "../../src/engine.ts";
import { TaskLog } from "../../src/tasklog.ts";
import type { Event } from "../../../protocol/index.ts";
import type { FastLike } from "../../src/lanes.ts";

// Loaded by path (as the bug bash does), so the runner's type check does not take in the page's files.
const MODEL = "../../../app/src/model.ts", ISLAND = "../../../app/src/islandPanel.ts", APPROVALS = "../../../app/src/approvals.ts";
const page = await import(MODEL) as Record<string, (...a: any[]) => any>;
const island = await import(ISLAND) as Record<string, (...a: any[]) => any>;
const approvals = await import(APPROVALS) as Record<string, (...a: any[]) => any>;

const made: string[] = [];
/** Remove every folder the journeys made (call from afterEach or afterAll). */
export function cleanUp(): void { while (made.length) rmSync(made.pop()!, { recursive: true, force: true }); }
export function tmp(label: string): string { const d = realpathSync(mkdtempSync(join(tmpdir(), `sim-${label}-`))); made.push(d); return d; }
export function writeAll(dir: string, files: Record<string, string>): void {
  for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), c); }
}
export const write = (file: string, content: string): Step => ({ tool: { name: "Write", input: { file_path: file, content } }, costUsd: 0.01 });
export const say = (text: string): Step => ({ text, costUsd: 0.01 });
export async function waitFor(cond: () => boolean, ms = 90_000): Promise<void> {
  const end = Date.now() + ms;
  while (!cond()) { if (Date.now() > end) throw new Error("timed out waiting"); await new Promise((r) => setTimeout(r, 20)); }
}

/** What the person sees after these events: the page's model, the receipt's verdict, the notch's cards. */
export function seen(events: readonly Event[]) {
  let m = page.initial!();
  for (const e of events) m = page.reduce!(m, e as never);
  const verdict = page.receiptVerdict!(m) as { kind: string; headline: string; line: string | null; say: string; proven?: boolean } | null;
  const jobs = island.islandJobs!(m) as { title: string; sub: string; state: string }[];
  return { m, verdict, jobs };
}

/** Words the engine must never show a person: raw errors, internals, broken templating. */
export const NOT_PLAIN = [/\bENOENT\b/, /\bEACCES\b/, /\bstderr\b/i, /\[object Object\]/, /\bundefined\b/, /\bNaN\b/, /\bat [\w.<>]+ \(.*:\d+:\d+\)/, /\bTypeError\b/, /\bSyntaxError\b/, /\$\{/];

/** One simulated person and their project. */
export class Persona {
  readonly events: Event[] = [];
  readonly project: string;
  readonly runner: AgentRunner;
  /** Everything this person read, in order: the transcript the persona panel reads. */
  readonly read: string[] = [];
  private n = 0;
  constructor(readonly who: string, files: Record<string, string>, script: Step[] | Step[][], o: { settings?: Record<string, unknown>; checker?: FastLike } = {}) {
    this.project = tmp(who.replace(/\W+/g, "-").toLowerCase());
    writeAll(this.project, files);
    this.runner = new AgentRunner({ shadowRoot: tmp("shadow"), engine: new ScriptedEngine(script), log: new TaskLog(":memory:"),
      emit: (e) => this.events.push(e), approvalTimeoutMs: 20_000, ...(o.settings ? { settings: o.settings as never } : {}), ...(o.checker ? { checker: o.checker } : {}) });
  }
  id(): string { return `${this.who}-${++this.n}`; }
  file(rel: string): string { return readFileSync(join(this.project, rel), "utf8"); }
  send(cmd: Record<string, unknown>): Promise<unknown> { return this.runner.handle({ v: 1, id: this.id(), ...cmd } as never); }
  /** Ask for something, the way the ask box or an AI tool's done hook starts a task, and wait for its receipt. */
  async ask(prompt: string, o: { agent?: string; budgetUsd?: number } = {}): Promise<Record<string, any>> {
    const before = this.events.filter((e) => e.type === "receipt").length;
    await this.send({ type: "agent.start", project: this.project, agent: o.agent ?? "builder-1", mode: "drive", prompt, model: "claude-sonnet-5-5", budgetUsd: o.budgetUsd ?? 3 });
    await waitFor(() => this.events.filter((e) => e.type === "receipt").length > before);
    const r = this.events.filter((e) => e.type === "receipt").at(-1) as Record<string, any>;
    this.look(`asked: ${prompt}`);
    return r;
  }
  /** Undo the last task, as the receipt's Undo button does. */
  async undo(): Promise<void> {
    const cp = (this.events.filter((e) => e.type === "checkpoint.created").at(-1) as Record<string, any>).checkpoint;
    await this.send({ type: "checkpoint.restore", project: this.project, checkpoint: cp });
    this.look("pressed Undo");
  }
  /** Record what the person sees now, for the transcript. */
  look(what: string): ReturnType<typeof seen> {
    const s = seen(this.events);
    this.read.push(`[${what}]`);
    if (s.verdict) this.read.push(`receipt: ${s.verdict.say}`);
    for (const st of (s.m.task?.proof?.steps ?? []) as { label: string; status: string; summary?: string; detail?: string }[]) {
      this.read.push(`  ${st.status === "passed" ? "ok" : st.status}: ${st.label}${st.summary ? `: ${st.summary}` : st.status === "passed" && st.detail ? `: ${st.detail}` : ""}`);
    }
    for (const j of s.jobs) this.read.push(`notch: ${j.title}${j.sub ? ` / ${j.sub}` : ""}`);
    for (const a of this.events.filter((e) => e.type === "approval.request") as Record<string, any>[]) {
      const w = approvals.approvalWords!(a, this.project) as Record<string, unknown>;
      this.read.push(`card: ${JSON.stringify(w)}`);
    }
    return s;
  }
  /** The checks every journey must pass, whatever it did. */
  fairness(): string[] {
    const bad: string[] = [];
    const { m, verdict, jobs } = seen(this.events);
    // 1. Proven only when a check passed: a receipt marked proven needs a passed proof result before it.
    for (const [i, e] of this.events.entries()) {
      const r = e as Record<string, any>;
      if (e.type !== "receipt" || r.proof !== "passed") continue;
      const results = this.events.slice(0, i).filter((x) => x.type === "proof.result") as Record<string, any>[];
      if (results.at(-1)?.verdict !== "passed") bad.push(`receipt ${i} says proven with no passed check before it`);
    }
    // 2. Every receipt that changed files can be undone: a checkpoint was made for its task.
    const receipts = this.events.filter((e) => e.type === "receipt") as Record<string, any>[];
    if (receipts.some((r) => Number(r.changed ?? 0) > 0) && !this.events.some((e) => e.type === "checkpoint.created")) bad.push("files changed with no checkpoint to undo to");
    // 3. Plain words in everything the person reads.
    const words = [verdict?.say ?? "", ...jobs.flatMap((j) => [j.title, j.sub]),
      ...((m.task?.proof?.steps ?? []) as { summary?: string }[]).map((s) => s.summary ?? ""),
      ...(this.events.filter((e) => e.type === "protocol.error") as Record<string, any>[]).map((e) => String(e.reason ?? ""))];
    for (const w of words) for (const re of NOT_PLAIN) if (re.test(w)) bad.push(`not plain (${re}): ${w.slice(0, 160)}`);
    // 4. Nothing left running once the journey is over.
    const last = new Map<string, string>();
    for (const e of this.events) if (e.type === "agent.state") last.set(String((e as Record<string, any>).agent), String((e as Record<string, any>).state));
    for (const [agent, state] of last) if (["running", "checking", "starting"].includes(state)) bad.push(`${agent} is still ${state}`);
    return bad;
  }
}

/** Where a persona's transcript is written when SIM_TRANSCRIPTS names a folder (for the persona panel); otherwise nowhere. */
export function keepTranscript(p: Persona, name: string): void {
  const dir = process.env.SIM_TRANSCRIPTS;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.txt`), `${p.who}\n\n${p.read.join("\n")}\n`);
}

/** M133: a stand in for the cheap model that reads the ask: answers with these promises (as JSON), and counts its calls. */
export function askReader(promises: unknown[]): FastLike & { calls: number } {
  const r = { calls: 0, async run() { r.calls++; return { text: JSON.stringify(promises), costUsd: 0.003 }; } };
  return r;
}
