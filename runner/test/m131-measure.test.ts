// M131 (measure everything): a finished task keeps how many tokens it used and how long each check took, so later numbers
// can come from real runs on this Mac. Counts and times only: never words, files or code. Never sent anywhere.
import { describe, expect, test } from "bun:test";
import { TaskLog } from "../src/tasklog.ts";

describe("M131: the task log keeps tokens and check times", () => {
  test("a finished task keeps its token counts and each check's time", () => {
    const log = new TaskLog(":memory:");
    const id = log.start({ project: "/p", agent: "a", mode: "drive", label: "x", startedAt: "2026-12-02T10:00:00Z" });
    log.finish(id, "done", 0.05, "2026-12-02T10:01:00Z", { checkpoint: "cp_1", changed: 2, proof: "passed",
      tokens: { in: 12000, cacheRead: 30000, out: 900 }, rungMs: { tests: 4200, browser: 1800, made_up: 5 } });
    expect(log.measures()).toEqual([{ proof: "passed", usd: 0.05, seconds: 60, tokens: { in: 12000, cacheRead: 30000, out: 900 }, rungMs: { tests: 4200, browser: 1800 } }]);
  });
  test("nonsense is never kept: negative or fractional counts, unknown checks", () => {
    const log = new TaskLog(":memory:");
    const id = log.start({ project: "/p", agent: "a", mode: "drive", label: "x", startedAt: "2026-12-02T10:00:00Z" });
    log.finish(id, "done", 0, "2026-12-02T10:00:10Z", { checkpoint: "cp_1", changed: 0, proof: "skipped", tokens: { in: -1, cacheRead: 1.5, out: 3 }, rungMs: { tests: -4, browser: Infinity } });
    expect(log.measures()[0]).toMatchObject({ tokens: null, rungMs: {} });
  });
  test("an older task with nothing kept reads as unknown, not zero", () => {
    const log = new TaskLog(":memory:");
    const id = log.start({ project: "/p", agent: "a", mode: "drive", label: "x", startedAt: "2026-12-02T10:00:00Z" });
    log.finish(id, "done", 0.01, "2026-12-02T10:00:05Z", { checkpoint: "cp_1", changed: 1, proof: "passed" });
    expect(log.measures()[0]).toMatchObject({ tokens: null, rungMs: {} });
  });
});

// Through the real engine: a task's tokens and check times reach the log.
import { cleanUp, Persona, say, write } from "./sim/harness.ts";
import { afterAll } from "bun:test";
afterAll(cleanUp);
describe("M131: a real task fills the measures", () => {
  test("tests ran: their time is kept, and the task's tokens", async () => {
    const p = new Persona("measured", { "package.json": JSON.stringify({ name: "m", scripts: { test: "node t.js" } }), "t.js": "process.exit(0)\n", "a.js": "1\n" },
      [write("a.js", "2\n"), say("Done.")]);
    const log = (p.runner as unknown as { o: { log: TaskLog } }).o.log;
    await p.ask("Change a to 2");
    const m = log.measures().at(-1)!;
    expect(m.proof).toBe("passed");
    expect(typeof m.rungMs.tests).toBe("number");
    expect(m.tokens).not.toBeNull();
  }, 60_000);
});
