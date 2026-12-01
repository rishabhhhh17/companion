// M129: every feature has a simulated person walking it. Each protocol command (protocol/commands.json) must be sent by a
// test that drives the real engine: the in process AgentRunner, the real program (src/main.ts), the review, lessons, lanes
// or watch services, the M129 persona harness, or the real team and link clients against the real server code. A new
// command with no such test fails here, so a new feature cannot ship without a journey.
//
// Voice, Show me how's screen capture and the notch drawn on screen live in the Rust shell, not in these commands; they are
// walked by hand on a real Mac (docs/milestones/M109-real-mac-guide.md).
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const commands = Object.keys((JSON.parse(readFileSync(join(ROOT, "../protocol/commands.json"), "utf8")) as { commands: Record<string, unknown> }).commands);

/** What makes a test one that drives the real engine, not a unit test of one function. */
const DRIVERS = ["new AgentRunner", "src/main.ts", "ReviewService", "WalkService", "new Watch", "AssistService", "./harness.ts", "TeamClient", "ReceiptLinks"];

/** Commands the engine's program turns one for one into a client call (runner/src/main.ts), walked at that call against the
 *  real server code: the command -> the persona file and the call it makes there. */
const CLIENT_WALKS: Record<string, [string, string]> = {
  "team.make": ["sim/sim-team.test.ts", ".make("], "team.join": ["sim/sim-team.test.ts", ".join("], "team.show": ["sim/sim-team.test.ts", ".refresh("],
  "team.rules": ["sim/sim-team.test.ts", ".setRules("], "team.share": ["sim/sim-team.test.ts", ".setShare("], "team.invite": ["sim/sim-team.test.ts", ".newInvite("],
  "team.remove": ["sim/sim-team.test.ts", ".remove("], "team.leave": ["sim/sim-team.test.ts", ".leave("],
  "receipt.share": ["sim/sim-team.test.ts", "links.share("], "receipt.shares": ["sim/sim-team.test.ts", "links.list("], "receipt.unshare": ["sim/sim-team.test.ts", "links.remove("],
};

function testFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) testFiles(p, out);
    else if (/\.test\.ts$/.test(name) || name === "harness.ts") out.push(p);
  }
  return out;
}
const tests = testFiles(join(ROOT, "test")).map((p) => ({ p, text: readFileSync(p, "utf8") })).filter((f) => DRIVERS.some((d) => f.text.includes(d)));
const sentIn = (cmd: string) => tests.filter((f) => new RegExp(`["'\`]${cmd.replace(/\./g, "\\.")}["'\`]`).test(f.text));

describe("M129: every feature is walked by a simulated person", () => {
  test("the client walks name real files and real calls", () => {
    for (const [cmd, [file, call]] of Object.entries(CLIENT_WALKS)) {
      expect(commands, cmd).toContain(cmd);
      expect(readFileSync(join(ROOT, "test", file), "utf8"), `${cmd} in ${file}`).toContain(call);
    }
  });
  test("every protocol command is sent by a test that drives the real engine", () => {
    const missing = commands.filter((c) => !CLIENT_WALKS[c] && sentIn(c).length === 0);
    // A new feature needs a journey: add it to a persona in runner/test/sim/, or drive it in a test of the real engine.
    expect(missing).toEqual([]);
  });
});
