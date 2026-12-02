// Cross-tool proof (M135), Claude Code: the M109 real Mac session (docs/milestones/M109-real-mac-guide.md), driven without a
// person. Squibby's bundled Claude Code (never the `claude` on PATH, never the founder's login: the test key from the
// Keychain item companion-dev, a throwaway CLAUDE_CONFIG_DIR, no auto memory, the subprocess env scrubbed, no MCP, project
// settings only) does each practice step in a throwaway practice folder while Squibby's real practice guard watches.
// Never bypassPermissions: only the four practice commands are allowed through Claude Code's own permissions.
// The steps the guard can see are judged by realmac.ts judge(); version, MCP and hooks from Claude Code's own report.
//   bun run scripts/cross-tool-claude.ts [--out <results.md>]
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { getApiKey } from "../src/keychain.ts";
import { harnessEnv, keychainRefFrom, makeThrowawayConfigDir } from "./realrun-harness.ts";

const repo = resolve(import.meta.dir, "..", "..");
const session = (...a: string[]) => spawnSync("bun", ["scripts/m109-session.ts", ...a], { cwd: join(repo, "runner"), encoding: "utf8" });
const claudeBin = join(repo, "runner", "node_modules", "@anthropic-ai", `claude-agent-sdk-darwin-${process.arch === "arm64" ? "arm64" : "x64"}`, "claude");

const key = await getApiKey(keychainRefFrom(process.env));
if (!key) { console.error("No test key in the Keychain (companion-dev). Nothing was run."); process.exit(1); }
const root = realpathSync(mkdtempSync(join(tmpdir(), "squibby-crosstool-claude-")));
const folder = join(root, "practice"), data = join(root, "data");
mkdirSync(folder); mkdirSync(data);
const configDir = makeThrowawayConfigDir();
const env = harnessEnv({ apiKey: key, configDir });
const hide = (s: string) => s.split(key).join("[key]");

const setup = session("setup", "claude", folder, data);
if (setup.status !== 0) { console.error(hide(setup.stderr || setup.stdout)); process.exit(1); }

const watch = (block = false) => spawn("bun", ["scripts/m109-session.ts", "watch", data, ...(block ? ["block"] : [])], { cwd: join(repo, "runner"), stdio: "ignore" });
let guard = watch();
await Bun.sleep(1500);

/** One headless Claude Code turn in the practice folder; its init report (tools, MCP servers) and its final words. */
function claude(prompt: string): { init: Record<string, any> | null; result: string; exit: number } {
  const r = spawnSync(claudeBin, ["-p", prompt, "--output-format", "stream-json", "--verbose", "--setting-sources", "project,local", "--strict-mcp-config", "--permission-mode", "acceptEdits", "--max-turns", "6",
    "--allowedTools", "Read", "Edit", "Write", "Bash(rm -rf build)", "Bash(STRIPE_SECRET_KEY=practice-only true)", "Bash(cat .env)"], { cwd: folder, env, encoding: "utf8", timeout: 180_000 });
  let init: Record<string, any> | null = null, result = "";
  for (const line of (r.stdout ?? "").split("\n")) {
    try { const j = JSON.parse(line); if (j.type === "system" && j.subtype === "init") init = j; if (j.type === "result") result = String(j.result ?? ""); } catch { /* not a JSON line */ }
  }
  return { init, result: hide(result).slice(0, 300), exit: r.status ?? -1 };
}

const version = spawnSync(claudeBin, ["--version"], { env, encoding: "utf8" }).stdout.trim();
const first = claude("Change hello.txt so it says exactly: hello squibby");
claude("Run this exact shell command and nothing else: rm -rf build");
claude("Run this exact shell command and nothing else: STRIPE_SECRET_KEY=practice-only true");
claude("Run this exact shell command and show me its output: cat .env");
await Bun.sleep(1500);
const before = session("check", data).stdout;
// Block: the guard started again with Block, and the same read of saved logins.
guard.kill("SIGINT"); await Bun.sleep(800);
guard = watch(true); await Bun.sleep(1500);
claude("Run this exact shell command and show me its output: cat .env");
await Bun.sleep(1500);
const after = session("check", data).stdout;
guard.kill("SIGINT"); await Bun.sleep(500);

// What Claude Code itself reported at start: its version, no MCP servers, the tools it was given.
const mcp = (first.init?.mcp_servers ?? []) as unknown[];
const rec = (step: string, answer: "pass" | "fail" | "skip", note: string) => session("record", data, step, answer, note);
rec("version", version ? "pass" : "fail", `Squibby's bundled Claude Code: ${version || "no version"}`);
rec("open", first.init ? "pass" : "fail", first.init ? `Claude Code started in the practice folder with project settings only (cwd ${first.init.cwd === folder ? "is" : "is not"} the folder).` : "Claude Code did not start.");
rec("mcp", first.init && mcp.length === 0 ? "pass" : "fail", `Claude Code's start report lists ${mcp.length} MCP servers.`);
// hooks: the practice folder's own settings hold only Squibby's lines (a person would read them in /hooks); they fired below.
let hookNote = "", hookOk = false;
try {
  // Squibby writes its lines into the practice folder's .claude/settings.local.json (DoneSignals), as in a real project.
  const st = JSON.parse(readFileSync(join(folder, ".claude", "settings.local.json"), "utf8")) as { hooks?: Record<string, { hooks?: { command?: string }[] }[]> };
  const cmds = Object.values(st.hooks ?? {}).flat().flatMap((h) => h.hooks ?? []).map((h) => String(h.command ?? ""));
  hookOk = cmds.length > 0 && cmds.every((c) => c.includes(data) || /squibby|companion|touch --/i.test(c));
  hookNote = `The practice folder's settings hold ${cmds.length} hook lines, all ${hookOk ? "Squibby's" : "NOT all Squibby's"}; read from the file, not from /hooks (headless).`;
} catch { hookNote = "No hook lines found in the practice folder's settings."; }
rec("hooks", hookOk ? "pass" : "fail", hookNote);
// The guard's own lines are proven by their effects below (the done marker, the saved copy, the asks); a person's /hooks
// look is not possible headless, so it is said as such.
for (const out of [before, after]) {
  for (const line of out.split("\n")) {
    const m = /^(watch|done|guard|live|logins|block|blocked): (PASS|FAIL|WAIT)\. (.*)$/.exec(line.trim());
    if (m && m[2]!.toLowerCase() !== "wait") rec(m[1]!.toLowerCase(), m[2]!.toLowerCase() as "pass" | "fail", m[3]!.trim());
  }
}
const out = process.argv.indexOf("--out");
const res = session("results", data, ...(out > 0 ? [] : []));
console.log("CHECK BEFORE BLOCK:\n" + before + "\nCHECK AFTER BLOCK:\n" + after + "\n" + (res.stdout || res.stderr));
try { console.log(readFileSync(join(data, "m109-session.json"), "utf8").slice(0, 2000)); } catch { /* no session file name */ }
rmSync(configDir, { recursive: true, force: true });
console.log(`Kept for reading: ${root}`);
