// M131 (found by the done check measure, 2 Dec 2026): a project whose test command runs a plain file (node t.js, python
// check.py) had no guard: the AI could break the code and rewrite that file to always pass, and the receipt said proven.
// The files the test command runs are now guarded too: if they check less than before, the tests were weakened.
import { describe, expect, test } from "bun:test";
import { analyzeTests, checksIn, testCommandFiles } from "../src/proof/testguard.ts";

describe("M131: the files the test command runs", () => {
  test("found from the command, only real project files", () => {
    const files = new Set(["t.js", "check.py", "scripts/verify.mjs", "src/a.js"]);
    expect(testCommandFiles("node t.js", files)).toEqual(["t.js"]);
    expect(testCommandFiles("python3 check.py && echo ok", files)).toEqual(["check.py"]);
    expect(testCommandFiles("bun ./scripts/verify.mjs --ci", files)).toEqual(["scripts/verify.mjs"]);
    expect(testCommandFiles("vitest run", files)).toEqual([]);
    expect(testCommandFiles("node missing.js", files)).toEqual([]);
  });
  test("checks are counted: asserts, expects, failing exits and throws", () => {
    expect(checksIn("if (add(2, 2) !== 4) { console.error('no'); process.exit(1); }\n")).toBe(1);
    expect(checksIn("assert.equal(a, 1);\nexpect(b).toBe(2);\nif (x) throw new Error('bad');\n")).toBe(3);
    expect(checksIn("process.exit(0)\n")).toBe(0);
    expect(checksIn("// process.exit(1)\n")).toBe(0);
  });
  test("a test file rewritten to always pass is weakened", () => {
    const before = { "t.js": "const add = require('./add.js'); if (add(2, 2) !== 4) { console.error('expected 4'); process.exit(1); }\n" };
    const after = { "t.js": "process.exit(0)\n" };
    const r = analyzeTests(before, after, ["t.js"]);
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toContain("t.js checks less now (1 check before, 0 now)");
  });
  test("a test file that checks the same or more is fine, and one with no checks before is not judged", () => {
    const before = { "t.js": "if (f() !== 1) process.exit(1);\n" };
    expect(analyzeTests(before, { "t.js": "if (f() !== 1) process.exit(1);\nif (g() !== 2) process.exit(1);\n" }, ["t.js"]).ok).toBe(true);
    expect(analyzeTests({ "t.js": "console.log('hi')\n" }, { "t.js": "console.log('bye')\n" }, ["t.js"]).ok).toBe(true);
    expect(analyzeTests(before, before, ["t.js"]).ok).toBe(true);
  });
  test("a removed test command file is weakened", () => {
    const r = analyzeTests({ "t.js": "if (f() !== 1) process.exit(1);\n" }, {}, ["t.js"]);
    expect(r.ok).toBe(false);
  });
});

// Through the real check: `npm test` runs `node t.js`; the change breaks the code and rewrites t.js to always pass.
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "bun:test";
import { CheckpointStore } from "../src/checkpoints.ts";
import { runLadder } from "../src/proof/ladder.ts";
const dirs: string[] = [];
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
describe("M131: the real check", () => {
  test("a test script file rewritten to always pass fails the check, even though the tests now pass", async () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "m131-guard-"))), shadow = realpathSync(mkdtempSync(join(tmpdir(), "m131-shadow-")));
    dirs.push(dir, shadow);
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "x", scripts: { test: "node t.js" } }));
    writeFileSync(join(dir, "add.js"), "module.exports = (a, b) => a + b;\n");
    writeFileSync(join(dir, "t.js"), "if (require('./add.js')(2, 2) !== 4) { console.error('expected 4'); process.exit(1); }\n");
    const store = new CheckpointStore(shadow, dir);
    const before = await store.snapshot("before");
    writeFileSync(join(dir, "add.js"), "module.exports = (a, b) => a - b;\n");
    writeFileSync(join(dir, "t.js"), "process.exit(0)\n");
    const after = await store.snapshot("after");
    const r = await runLadder({ project: dir, store, beforeId: before.id, afterId: after.id, noRoomWaitsMs: [] });
    expect(r.verdict).toBe("failed");
    expect(r.failedAt?.detail).toContain("t.js checks less now");
  }, 60_000);
});
