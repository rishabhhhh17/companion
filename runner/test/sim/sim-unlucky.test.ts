// M129 persona: the unlucky person. Their AI tool keeps failing the same check; they stop a task halfway; their project has
// nothing to check. Every one must end in plain words with a way back, never "proven", never a screen left running.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanUp, keepTranscript, Persona, say, waitFor, write } from "./harness.ts";

afterAll(cleanUp);

describe("persona: the unlucky person", () => {
  test("the same test fails every try: never proven, the tries stop, the words stay plain", async () => {
    const pkg = JSON.stringify({ name: "shop", scripts: { test: "node t.js" } });
    const p = new Persona("unlucky: always failing", { "package.json": pkg, "t.js": "console.error('expected total 12 but got 13'); process.exit(1)\n", "src.js": "v0\n" },
      [[write("src.js", "v1\n")], [write("src.js", "v2\n")], [write("src.js", "v3\n")], [write("src.js", "v4\n")]]);
    const done = p.ask("Fix the total");
    // The engine stops trying on its own (the loop breaker), and either ends or asks the person what next.
    await Promise.race([done, waitFor(() => p.events.some((e) => (e.type as string).includes("stuck")), 120_000)]);
    if (p.events.some((e) => (e.type as string).includes("stuck"))) await p.send({ type: "agent.interrupt", agent: "builder-1" });
    const receipt = await done;
    expect(receipt.proof).not.toBe("passed");
    const shown = p.look("after the tries");
    expect(shown.verdict?.proven ?? false).toBe(false);
    expect(p.fairness()).toEqual([]);
    keepTranscript(p, "unlucky-failing");
  }, 180_000);

  test("stopped halfway, then Undo: every file is back and nothing says done", async () => {
    const p = new Persona("unlucky: stopped halfway", { "a.txt": "orig\n" },
      [write("a.txt", "changed by the AI\n"), { delayMs: 5_000, text: "still working", costUsd: 0.01 }, write("b.txt", "new file\n")]);
    const run = p.ask("Change a lot of things");
    await waitFor(() => readFileSync(join(p.project, "a.txt"), "utf8") === "changed by the AI\n");
    await p.send({ type: "agent.interrupt", agent: "builder-1" });
    const receipt = await run;
    expect(receipt.ended).not.toBe("done");
    await p.undo();
    expect(p.file("a.txt")).toBe("orig\n");
    expect(existsSync(join(p.project, "b.txt"))).toBe(false);
    expect(p.fairness()).toEqual([]);
    keepTranscript(p, "unlucky-stopped");
  }, 60_000);

  test("a folder with nothing Squibby can check: said plainly, never proven", async () => {
    const p = new Persona("unlucky: nothing to check", { "notes.txt": "my ideas\n" }, [write("notes.txt", "my ideas, tidied\n"), say("Tidied your notes.")]);
    const receipt = await p.ask("Tidy my notes");
    expect(receipt.proof).not.toBe("passed");
    p.look("after the task");
    expect(p.fairness()).toEqual([]);
    keepTranscript(p, "unlucky-nothing");
  }, 60_000);
});
