// M129 persona: a careful person going through Settings and the notch, against the real engine program (runner/src/main.ts,
// started as the app starts it, JSON lines in and out). They turn on Squibby's own counts, then erase them; copy the done
// line to paste into an AI tool Squibby does not know; and press Go to on a session Squibby never saw. Each answer must be
// plain, and nothing may open another app on its own.
import { afterAll, describe, expect, test } from "bun:test";
import { join } from "node:path";
import { cleanUp, tmp } from "./harness.ts";

afterAll(cleanUp);

function program() {
  const data = tmp("data");
  const proc = Bun.spawn(["bun", join(import.meta.dir, "../../src/main.ts")], {
    stdin: "pipe", stdout: "pipe", stderr: "pipe",
    env: { ...process.env, COMPANION_DATA: data, COMPANION_ENGINE: "scripted", COMPANION_SCRIPT: "[]" },
  });
  const lines: string[] = [];
  let buf = "";
  const done = (async () => {
    const dec = new TextDecoder();
    for await (const chunk of proc.stdout) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) { lines.push(buf.slice(0, i)); buf = buf.slice(i + 1); }
    }
  })();
  let n = 0;
  const send = (o: Record<string, unknown>) => { proc.stdin.write(JSON.stringify({ v: 1, id: `s${++n}`, ...o }) + "\n"); proc.stdin.flush(); };
  const events = () => lines.map((l) => JSON.parse(l) as Record<string, any>);
  const waitFor = async (cond: () => boolean, ms = 10_000) => { const end = Date.now() + ms; while (!cond()) { if (Date.now() > end) throw new Error("timed out; saw: " + lines.join(" | ").slice(0, 600)); await new Promise((r) => setTimeout(r, 20)); } };
  const close = async () => { proc.stdin.end(); await proc.exited; await done; };
  return { send, events, waitFor, close };
}

describe("persona: the careful person in Settings", () => {
  test("Squibby's own counts: on, then Erase, leaves nothing counted", async () => {
    const p = program();
    p.send({ type: "metrics.set", enabled: true });
    p.send({ type: "metrics.note", name: "practice_started" });
    p.send({ type: "metrics.erase" });
    await p.waitFor(() => p.events().filter((e) => e.type === "metrics.summary").length >= 2);
    const last = p.events().filter((e) => e.type === "metrics.summary").at(-1)!;
    expect(JSON.stringify(last)).not.toMatch(/"practice_started":\s*[1-9]/);
    await p.close();
  }, 30_000);

  test("the done line for an AI tool Squibby does not know: one plain line, quoted, nothing else", async () => {
    const p = program();
    const project = tmp("it's a project");
    p.send({ type: "donesignal.anyLine", project });
    await p.waitFor(() => p.events().some((e) => e.type === "donesignal.anyLine" || e.type === "protocol.error"));
    const e = p.events().find((x) => x.type === "donesignal.anyLine")!;
    expect(e.line.startsWith("/usr/bin/touch -- '")).toBe(true);
    expect(e.line).not.toContain("\n");
    // The folder's name never appears in it (it touches a file in Squibby's own data folder, named by a hash), so a quote or
    // a space in the name cannot change what the line does.
    expect(e.line).not.toContain("it's a project");
    expect(e.line).toMatch(/^\/usr\/bin\/touch -- '[^']+\/done\/[0-9a-f]+\.any'$/);
    await p.close();
  }, 30_000);

  test("Go to on a session Squibby never saw: said as unknown, and no other app is opened", async () => {
    const p = program();
    p.send({ type: "tool.jump", project: tmp("never-seen"), tool: "claude" });
    await p.waitFor(() => p.events().some((e) => e.type === "tool.jumped"));
    expect(p.events().find((e) => e.type === "tool.jumped")).toMatchObject({ ok: false, why: "unknown" });
    await p.close();
  }, 30_000);
});
