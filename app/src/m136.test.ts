// M136 (Flowflow runs really well before launch, 2 Dec 2026): four runtime bugs a code review found in the notch, each with
// the exact sequence that triggers it. Tests first.
import { describe, expect, test } from "bun:test";
import { islandJobs, miniReceipt, panelView } from "./islandPanel.ts";
import { attentionSessions } from "./notchFeed.ts";
import { initial, receiptVerdict, reduce, type Model } from "./model.ts";
import { verdictOf } from "./verdict.ts";
import { peekSignals } from "./peekOut.ts";

const ev = (o: Record<string, unknown>) => ({ v: 1, id: "e", ...o });
const run = (es: Record<string, unknown>[], m: Model = initial()): Model => es.reduce<Model>((acc, e) => reduce(acc, e as never), m);
const START = [ev({ type: "checkpoint.created", project: "/p", agent: "a", checkpoint: "cp_1", label: "Before: fix the signup button", files: 3, skipped: [] }), ev({ type: "agent.state", agent: "a", state: "working" })];
const tool = (outcome: string, id = "t1") => ev({ type: "agent.tool", agent: "a", tool: "Bash", summary: "rm -rf data", toolUseId: id, undoable: false, outcome });
const ask = ev({ type: "approval.request", approval: "ap_1", agent: "a", checkpoint: "cp_1", toolUseId: "t2", risk: "irreversible", title: "Delete the data folder?", expiresAt: "2099-01-01T00:00:00Z" });
const RECEIPT = (changed: number, proof = "passed") => ev({ type: "receipt", agent: "a", checkpoint: "cp_1", changed: Array.from({ length: changed }, (_, i) => ({ file: `f${i}.ts`, kind: "modified" })), commands: 1, notUndoable: [], proof, usdEstimate: 0.01, ended: "done", fix: true });

describe("M136.1: the notch never says an agent needs you when nothing waits", () => {
  test("a command a rule blocked (a finished line) is not waiting on anyone, before or after the task ends", () => {
    const m = run([...START, tool("blocked")]);
    expect(attentionSessions(m)).toEqual([]);
    expect(attentionSessions(run([RECEIPT(1), ev({ type: "agent.state", agent: "a", state: "done" })], m))).toEqual([]);
  });
  test("one question is counted once", () => {
    const m = run([...START, tool("needs_approval", "t2"), ask]);
    expect(attentionSessions(m)).toHaveLength(1);
  });
});

describe("M136.2: a finished task is never shown as working while something else is busy", () => {
  test("after the task's receipt, another agent checking: the card is the result, not the old task working", () => {
    const m = run([...START, RECEIPT(2), ev({ type: "agent.state", agent: "a", state: "done" }), ev({ type: "agent.state", agent: "pointer", state: "checking" })]);
    const jobs = islandJobs(m);
    expect(jobs.some((j) => j.tone === "working" && j.key === "task:a")).toBe(false);
  });
  test("while the task itself works, its card is shown as working", () => {
    expect(islandJobs(run(START)).some((j) => j.key === "task:a" && j.tone === "working")).toBe(true);
  });
});

describe("M136.3: nothing changed is never called fixed", () => {
  test("checks passed but no file changed: the notch title does not say fixed", () => {
    const m = run([...START, RECEIPT(0), ev({ type: "agent.state", agent: "a", state: "done" })]);
    const v = receiptVerdict(m)!;
    expect(v.kind).toBe("passes");
    expect(miniReceipt(m, v).title.toLowerCase()).not.toContain("fixed");
  });
  test("a proven fix still says fixed", () => {
    const m = run([...START, ev({ type: "proof.result", agent: "a", verdict: "passed", steps: [{ rung: "tests", label: "Tests", status: "passed", detail: "" }], tries: 1 }), RECEIPT(2), ev({ type: "agent.state", agent: "a", state: "done" })]);
    const v = receiptVerdict(m)!;
    expect(v.kind).toBe("proven");
    expect(miniReceipt(m, v).title.toLowerCase()).toContain("fixed");
    void verdictOf;
  });
});

describe("M136.5: when the engine stops for good, no dead question stays", () => {
  test("the engine went down: its questions go, the panel shows no question and the peek no waiting dot", () => {
    const m = run([...START, ask, ev({ type: "app.runner_down", reason: "" })]);
    expect(m.approvals).toEqual([]);
    expect(panelView(m, islandJobs(m), { note: "", status: "" }).kind).not.toBe("questions");
    expect(peekSignals(m, Date.now()).waiting).toBe(false);
  });
});
