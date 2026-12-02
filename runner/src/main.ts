// The runner program. The app starts it, writes commands to stdin and reads events from
// stdout, one JSON line each. stderr is for logs only and never carries secrets.
import { setGoogleAccounts } from "./google/state.ts";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PROTOCOL_VERSION, serialize, type Command, type Event } from "../../protocol/index.ts";
import { AgentRunner } from "./agent.ts";
import { createEngine, createLanes, currentAuth, managedAuth, quickModelOf, readSettings, taskReachHost } from "./engines.ts";
import { ReceiptLinks } from "./receiptlinks.ts";
import { TeamClient } from "./team.ts";
import { AssistService, ImageStore } from "./lanes.ts";
import { Ledger } from "./ledger.ts";
import { promptHelpMemory } from "./memory/recall.ts";
import { MemoryStore } from "./memory/store.ts";
import { SilenceLedger } from "./review/silence.ts";
import { ToldLedger } from "./money/told.ts";
import { doctor } from "./doctor.ts";
import { release as releaseShotDrive } from "./ramdisk.ts";
import { VercelCli } from "./ship/deploy.ts";
import { realTools } from "./ship/livecheck.ts";
import { browserInstalled } from "./proof/browser.ts";
import { homedir } from "node:os";
import { heldKey } from "./keychain.ts";
import { testKey } from "./keytest.ts";
import { TaskLog } from "./tasklog.ts";
import { FileWalkStore, projectChecker } from "./walk.ts";
import { WalkService } from "./walkservice.ts";
import { lessonsFromProject } from "./lessongen.ts";
import { Metrics } from "./metrics.ts";
import { BrowserSetup, pretendInstaller } from "./proof/browsersetup.ts";
import { SPENDING_FILE, SpendingStore, startingLimit } from "./spending.ts";
import { Warmer } from "./warm.ts";
import { resolveClaudeBinary } from "./sdkEngine.ts";
import { RunnerSettings } from "./settings.ts";
import { groupStops, newlyOff, offNow, refusal, stopGroupsFor } from "./groups.ts";
import { Interrupts } from "./interrupts.ts";
import { slowFactor } from "./proof/options.ts";
import { nestedSandbox } from "./proof/box.ts";
import { WATCH_FILE, WatchEngine } from "./watch.ts";
import { GhCli } from "./connections.ts";
import { makeChecks, makeEvidence } from "./watchwire.ts";
import { PRODUCT, PRODUCT_S } from "./names.ts";
import { failure } from "./plainfail.ts";
import { pumpLine } from "./pump.ts";
import { claudeReachable } from "./reach.ts";
import { FreeFixes } from "./db.ts";
import { PlanGate } from "./plan.ts";
import { MODELS } from "./models.ts";
import { OWN_WORK, ReviewService } from "./review/service.ts";
import { OsvClient } from "./review/osv.ts";
import { setOwnSecretPatterns } from "./secretfiles.ts";
import { isKeyPractice, practiceKeyStep } from "./practicekey.ts";
import { DoneSignals, TOOL_HOOKS, type DonePlan } from "./donesignal.ts";
import { SessionWhere, toolBundleOf, type JumpResult } from "./jump.ts";
import { ToolBusy } from "./toolbusy.ts";
import { HOOKLESS_TOOLS, LiveFeed } from "./livefeed.ts";
import { HookGuard, SAVED_LABEL, waitingMinutesOf } from "./guard.ts";
import { askWaitOf, ToolAsks } from "./toolask.ts";
import { SessionStartNotes } from "./memory/sessionstart.ts";

const SDK_VERSION = "0.3.293";
const settings = readSettings(process.env);

let n = 0;
const metrics = new Metrics(join(settings.data, "metrics.json"));
const emit = (e: Event) => { metrics.observe(e); process.stdout.write(serialize(e) + "\n"); };
const say = (e: Record<string, unknown>) => emit({ v: PROTOCOL_VERSION, id: `r${++n}`, ts: new Date().toISOString(), ...e } as unknown as Event);

// If a local file is damaged or cannot be written, Companion still starts and says so in plain words.
const notes: string[] = [];
const problem = (m: string) => { notes.push(m); };
// A full disk or a folder that cannot be written must not stop the engine from starting (the supervisor gives up after a few tries).
try { mkdirSync(join(settings.data, "shadow"), { recursive: true }); } catch { problem(`${PRODUCT_S} folder for undo points could not be made on this Mac, so Undo may not work until there is room.`); }
// The settings the shell applied (settings.apply, T16): in memory only, read by each task as it starts, and by the fast lane
// for each request ("Claude for quick answers").
const runnerSettings = new RunnerSettings();
// Must fix 16: with the real Claude, a quick look that it is in reach comes before each request (reach.ts), so offline is
// said at once instead of after Claude Code's tries.
const claudeOnline = (host = "api.anthropic.com") => claudeReachable(host);
const lanes = settings.engine === "sdk" || settings.assistStub ? createLanes(settings, { reachable: settings.engine === "sdk" ? claudeOnline : undefined }, { quickModel: () => quickModelOf(runnerSettings) }) : null;
// The daily spending limit the person chose in Settings, kept in the data folder (a developer's setting wins, for tests).
const spending = new SpendingStore(join(settings.data, SPENDING_FILE));
// "My internet is slow" (net.slow): the waits for things that go over the internet are doubled, read each time.
const slow = () => slowFactor((k) => runnerSettings.get(k));
// The person's own Vercel tool: Ship deploys through it, and Point at the problem and Rescue read a failed deploy's build log through it (read only).
const vercel = new VercelCli(undefined, undefined, undefined, slow);
// Watch routines and the read only connections (F21): the person's own vercel and gh tools, through the same safe runner.
const gh = new GhCli(undefined, undefined, slow);
const watchList: { engine: WatchEngine | null } = { engine: null };
const taskLog = new TaskLog(join(settings.data, "tasks.db"), problem);
// The plan gate (plan.ts, F25): nothing is gated until the shell says payments are on (plan.state). The free fix count lives
// beside the task history and is opened only when it is first needed, so with payments off nothing about it is written.
const plan = new PlanGate({ fixes: () => new FreeFixes(taskLog.database), emit: (e) => say(e) });
const taskHost = taskReachHost(settings);
const receiptLinks = new ReceiptLinks({ dir: settings.data, auth: managedAuth(settings) });
// M124: the team this Mac is in, if any. Its rules apply from the start (only when a team is kept here; one request).
const team = new TeamClient({ dir: settings.data, auth: async () => { const a = await managedAuth(settings)(); return a ? { token: a.token, base: a.base } : null; } });
if (team.state()) void team.refresh().catch(() => {});
const teamInfo = () => { const s = team.state(), v = team.lastView(); return s ? { ...s, ...(v ? { role: v.role, members: v.members, rules: v.rules, name: v.name } : {}) } : null; };
const sayTeam = (extra: Record<string, unknown> = {}) => say({ type: "team.state", team: teamInfo(), ...extra });
const lastOf = (did: string, r: { ok: boolean; reason?: string; say?: string }) => ({ last: r.ok ? { ok: true, did } : { ok: false, did, ...(r.reason ? { reason: r.reason } : {}), ...(r.say ? { say: r.say } : {}) } });
const runner = new AgentRunner({ reachable: taskHost ? () => claudeOnline(taskHost) : undefined, settings: runnerSettings, ci: gh, watches: { forProject: (p) => watchList.engine?.forProject(p) ?? [] }, reviewState: (p) => review.stateFor(p), shadowRoot: join(settings.data, "shadow"), engine: createEngine(settings), log: taskLog, reviewer: process.env.COMPANION_REVIEW === "1" && settings.engine === "sdk" ? createEngine(settings) : undefined, ledger: new Ledger(join(settings.data, "ledger.db"), undefined, problem), moneyTold: (p) => toldLines(p), dailyCeilingUsd: startingLimit(process.env.COMPANION_DAILY_CEILING_USD, spending.read()), saveDailyLimit: (usd) => spending.save(usd), memoryDir: settings.data, startNotes: { refresh: (p, m) => sessionNotes.refresh(p, m) }, deployer: vercel, deployLogs: vercel, liveTools: realTools({ vercelAuthFile: join(homedir(), "Library", "Application Support", "com.vercel.cli", "auth.json"), browserReady: browserInstalled }), teamShare: (x) => { void team.share(x).catch(() => {}); }, fixes: plan, pictures: { workDir: join(settings.data, "work"), saveDir: join(settings.data, "receipts") }, bisect: { workDir: join(settings.data, "work") }, explainer: lanes && !settings.assistStub ? (req, signal) => lanes.fast.run({ ...req, raw: true }, () => {}, signal) : undefined, checker: lanes && !settings.assistStub ? lanes.fast : undefined, describer: lanes && !settings.assistStub ? lanes.describe : undefined, emit });
const watches = new WatchEngine({
  file: join(settings.data, WATCH_FILE), emit: (e) => say(e), get: (k) => runnerSettings.get(k), onProblem: problem,
  checks: makeChecks({ vercel, gh, project: (p, sig) => runner.checkWithoutModel(p, sig) }), evidence: makeEvidence({ vercel, gh }),
});
watchList.engine = watches;
// M52 (F30): the review of every change another AI tool makes in the open project. The words come from the fast lane, the
// stronger model (MODELS.review) only for a stop or a change to sign in or payments; both are booked like Explain. Fix it is
// an ordinary task, admitted by the plan gate and wrapped as the engine's own work like every other.
const strongLane = settings.engine === "sdk" && !settings.assistStub ? createLanes(settings, { reachable: claudeOnline }, { quickModel: () => MODELS.review }).fast : null;
/** The engine's own work in a project: the review counts nothing it writes, and starts again from what it left. Called
 *  before the work starts (rule: measure the other tool's changes first). */
function ownWork(project: string | undefined, start: () => Promise<unknown>, kind: string): Promise<unknown> {
  if (!project) return start();
  let settle!: () => void;
  review.around(project, new Promise<void>((r) => { settle = r; }), kind);
  const work = start();
  void work.then(settle, settle);
  return work;
}
// M57 feature 7: which "Don't flag this kind here again" lines the person pressed for, kept in this data folder, outside
// every project (review/silence.ts). A line the tool being reviewed writes into the project's memory file silences nothing.
const silences = new SilenceLedger(join(settings.data, "review-silenced.json"));
// M117: "I set this up outside the code" lines count only when the person pressed for them, kept the same way (money/told.ts).
const told = new ToldLedger(join(settings.data, "money-told.json"));
const toldLines = (p: string): string[] => { try { return told.lines(p, projectLines(p)); } catch { return []; } };
const projectLines = (p: string): string[] => { try { return new MemoryStore({ project: p, profileDir: settings.data }).list("project").entries.map((e) => e.text); } catch { return []; } };
// M113: the live feed in the notch (livefeed.ts): the tool's feed notes and guard requests, and the review watcher's paths for
// a tool with no hooks. In memory only; said as feed.update.
// M113 review: the folder fills in only for a project with a tool that has no feed hook connected (its done or guard line on).
// M115: also for a project where the person turned on a tool with no hooks (Zed, Junie, the AI Assistant, Xcode), whose
// changes are credited to it when it is the only one.
const liveFeed = new LiveFeed({ emit: (e) => say(e), hookless: (p) => doneSignals.watching(p).length > 0 || HOOKLESS_TOOLS.some((t) => (["done", "guard"] as const).some((h) => TOOL_HOOKS[t].includes(h) && doneSignals.plan(p, t, h).on)), credit: (p) => { const w = doneSignals.watching(p); return w.length === 1 ? w[0]! : null; } });
// M115: where each session of the person's own tools runs, from the process table as its hook runs (jump.ts), and Go to.
const sessionWhere = new SessionWhere({ emit: (e) => say(e), tab: () => runnerSettings.get("notch.jumpTab") !== false, bundleOf: (t) => toolBundleOf(t) });
const review = new ReviewService({
  plan: () => plan.planNow(),
  teamShare: (x) => { void team.share(x).catch(() => {}); },
  emit: (e) => say(e), seen: (p, rel) => liveFeed.folder(p, rel), setting: (k, p) => runnerSettings.get(k, p), store: (p) => runner.checkpointsFor(p), dropStore: (d) => runner.dropCheckpoints(d),
  cheap: lanes && !settings.assistStub ? lanes.fast : null, strong: strongLane,
  spend: { room: (p) => runner.roomFor(p), book: (p, usd) => runner.bookSpend(p, usd) },
  check: (p, sig, o) => runner.checkForReview(p, sig, o), busy: (p) => runner.busyIn(p), sandboxed: nestedSandbox,
  // M57 feature 7: "Don't flag this kind here again" is a line in the project's memory (What I remember), read each review,
  // and it counts only when the person pressed for it (silences).
  silenced: (p) => silences.lines(p, projectLines(p)),
  moneyTold: (p) => toldLines(p),
  // M58 (feature 9): the key practice's copy is reviewed by the rules alone, with no model and no cost.
  rulesOnly: (p) => isKeyPractice(p),
  // M57 feature 1: each review that ran is one row in the task history (names of files only), kept review.keepDays days.
  history: { add: (r) => taskLog.addReview(r, { keepDays: Number(runnerSettings.get("review.keepDays")) }), did: (p, b, d) => taskLog.reviewDid(p, b, d),
    // M101: Put these files back from History, and its link record (counts only, for M94).
    points: (p, b) => taskLog.reviewPoints(p, b), undone: (p, b, s) => taskLog.reviewUndone(p, b, s), recent: (p, n) => taskLog.recentReviewPoints(p, n) },
  // M95, the light tutor: a problem this review found that a later change fixed, and the person kept.
  learned: (p, kind, key) => runner.learnFromReview(p, kind, key),
  // M79 (T18): known serious problems in packages a change added, on OSV.dev. Names and versions only, a day's cache in
  // this data folder, and packages.check turns it off. A stand in engine (tests) never reaches OSV.
  ...(settings.engine === "sdk" && !settings.assistStub ? { packages: new OsvClient({ cacheFile: join(settings.data, "osv-cache.json") }) } : {}),
  fix: (start, check) => {
    const admitted = plan.admit(start);
    if (!admitted) return;
    metrics.observeCommand(admitted);
    // M104: the task checks each problem of the review again before its receipt (rules only, no model).
    if (check) runner.checkAfter(admitted.id, check);
    const p = ownWork(start.project, () => runner.handle(admitted), "agent.start").catch((e: Error) => say({ type: "protocol.error", ...failure(e, "review.fix") })).finally(() => { inflight.delete(p); runner.dropCheck(admitted.id); });
    inflight.add(p);
    return p;
  },
});
// M75 (roadmap 19, F30): the other tool's done signal. Only Squibby's own done folder is listened to; a marker for the project
// being reviewed ends its quiet time at once. The hook is written only after the person's yes (donesignal.add, confirm).
// M90: the person's own tool working (its guard hook ran), said for Flowflow's peek out of the notch; its done hook ends it.
const toolBusy = new ToolBusy({ emit: (e) => say(e) });
// M105: the tool that finished credits the batch it moves on; Codex's waiting signal is said as hook.waiting with its tool.
// M114: the asks of the person's own AI tools, answered only by their press in the notch (toolask.ts). In memory only.
const toolAsks = new ToolAsks({ emit: (e) => say(e), waitMs: () => askWaitOf(runnerSettings.get("notch.askWait")) * 1000 });
const doneSignals = new DoneSignals(settings.data, { onDone: (p, tool) => { guard.activity(p); toolBusy.done(p); liveFeed.done(p, tool); toolAsks.done(p, tool); review.doneSignal(p, tool); }, onWaiting: (p, tool) => guard.toolWaiting(p, tool) });
doneSignals.start();
// M78: the start block Claude Code's SessionStart hook prints, and the project's notes search index. Both are copies of the
// notes files, written only while the person has the start hook set up; copies left from a hook that is gone are removed.
const sessionNotes = new SessionStartNotes({ data: settings.data, signals: doneSignals, memoryDir: settings.data });
sessionNotes.sweep();
// M77 (the safety net): the guard and waiting hooks write into Squibby's own guard folder (guard.ts). A destructive command
// of the person's own Claude Code gets a shadow snapshot first (its own History row, never git), then the hook lets the
// command go; a waiting note is said for the notch. The snapshot changes no file, so it is not wrapped as the engine's own
// work: the review's batches go on as before. Nothing is blocked or changed, whatever happens here.
const guard = new HookGuard(doneSignals.guardFolder, {
  projectOf: (t) => doneSignals.projectOf(t),
  snapshot: (p, label) => runner.checkpointsFor(p).snapshot(label),
  emit: (e) => say(e),
  row: (r) => { if (r.label.startsWith(SAVED_LABEL)) taskLog.saved(r); },
  // M85: a live command in the person's own tool: their tool asks them first, with Squibby's reason (safety.askBeforeLive).
  askLive: () => runnerSettings.get("safety.askBeforeLive") !== false,
  asked: (r) => { taskLog.asked({ ...r, by: "tool" }); },
  // M103: a read of saved logins in the person's own tool: ask first where it can, tell otherwise (safety.savedLogins).
  logins: () => runnerSettings.get("safety.savedLogins"),
  waitingMinutes: () => waitingMinutesOf(runnerSettings.get("notch.waitingMinutes")),
  busy: (p) => toolBusy.seen(p),
  // M113: what the tool edits and runs, for the live feed.
  feed: (p, tool, text) => liveFeed.edit(p, tool, text),
  ran: (p, tool, text) => liveFeed.ran(p, tool, text),
  // M114: a permission request or a question of the person's own tool, for its card in the notch.
  toolAsk: (p, tool, ext, file, pid, text) => toolAsks.take(p, tool, ext, file, pid, text),
  // M115: where the session runs, read while its hook is still there.
  seen: (p, tool, pid, always) => { void sessionWhere.seen(p, tool, pid, always); },
});
guard.start();
const doneState = (project: string, tools: DonePlan[], problem?: string) =>
  say({ type: "donesignal.state", project, tools: tools.map((t) => ({ tool: t.tool, hook: t.hook, on: t.on, file: t.rel, adds: t.adds, creates: t.creates, ...(t.problem ? { problem: t.problem } : {}), ...(t.stale ? { stale: true } : {}) })), ...(problem ? { problem } : {}) });
// Prompt help is told what Companion remembers as each request is made (memory.tellClaude, memory.recallLength), and reads
// ph.useProjectInfo and ph.handBack on each request.
const assist = lanes ? new AssistService({ ...lanes, images: new ImageStore(), emit, memory: promptHelpMemory(runnerSettings, settings.data), settings: runnerSettings, spend: { room: (p) => runner.roomFor(p), book: (p, usd) => runner.bookSpend(p, usd) } }) : null;
const walks = new WalkService({ emit, lessonDirs: [join(settings.data, "lessons"), fileURLToPath(new URL("../../lessons", import.meta.url))], store: new FileWalkStore(join(settings.data, "walks")), checker: projectChecker, now: () => new Date().toISOString(), fromProject: lessonsFromProject, startWhereYouAre: () => runnerSettings.get("teach.startWhereYouAre") === true });
const inflight = new Set<Promise<unknown>>();
// The browser check's one time download: only on the person's press, ended by Stop everything, by the app closing, and by
// this engine being ended by force (the installer ends with it).
// The zero cost warm up (warm.ts): only the real engine has a Claude binary to read through.
const warmer = new Warmer({ binary: () => (settings.engine === "sdk" ? resolveClaudeBinary(settings.claudeBin, settings.claudeBinId) : null) });
const browser = new BrowserSetup({ emit: say, timeoutMs: () => 15 * 60_000 * slow(), ...(settings.browserStubMs ? pretendInstaller(settings.browserStubMs) : {}), ...(settings.browserStubInstaller ? { installer: settings.browserStubInstaller } : {}) });

// Must fix 28: the one Stop registry (interrupts.ts). Every long running part of the engine is registered here by name, and
// Stop everything, a group switched off and the engine closing all go through it. Its list (STOP_PARTS) names every part
// that must be here; one missing is said in the log at start, and runner/test/interrupts.test.ts fails on it.
const interrupts = new Interrupts();
{
  const g = groupStops({ runner, walks, browser, assist, watches });
  for (const [name, stop] of Object.entries(runner.stopParts())) interrupts.register(name as keyof ReturnType<typeof runner.stopParts>, { stop, ...(name === "tasks" ? { groups: g.tasks } : {}) });
  interrupts.register("walks", { stop: () => walks.stopAll(), groups: g.walks });
  interrupts.register("browser", { stop: () => browser.stop(), groups: g.browser });
  interrupts.register("warm", { stop: () => warmer.stop() });
  interrupts.register("watches", { stop: () => watches.stopAll(), groups: g.watches, close: () => watches.stop() });
  interrupts.register("review", { stop: () => review.stopAll(), close: () => review.stop() });
  interrupts.register("assist", { stop: () => assist?.cancelAll(), groups: g.assist });
  // M114: Stop everything hands every ask back to its tool (an empty answer, never a deny).
  interrupts.register("guard", { stop: () => { guard.stopWaits(); toolBusy.stop(); liveFeed.stop(); toolAsks.stop(); }, close: () => { toolAsks.stop(); guard.stop(); } });
  // The hooks are the person's own Claude Code's: Stop everything ends nothing of theirs, and the engine closing stops
  // listening to them (the start files stay for the next session, M78).
  interrupts.register("doneSignals", { stop: () => undefined, close: () => doneSignals.stop() });
  const missing = interrupts.missing();
  if (missing.length) process.stderr.write(`stop registry: not registered: ${missing.join(", ")}\n`);
}

// The app closing its end of the pipe is how we are told to stop; writing to a closed pipe must not look like a crash.
process.stdout.on("error", () => process.exit(0));
say({ type: "runner.hello", runnerVersion: "0.0.1", sdk: SDK_VERSION });
for (const m of notes) say({ type: "protocol.error", reason: m });
watches.start();   // the schedule runs only while this engine does
async function announceAuth() {
  if (settings.engine !== "sdk") return;
  const a = await currentAuth(settings);
  say({ type: "auth.status", method: a.method, ...(a.method === "api_key" ? { source: "keychain" } : {}) });
}
try { await announceAuth(); } catch { say({ type: "auth.status", method: "unknown" }); }   // a failed look-up must not stop the engine starting

// One thing going wrong in the background must never take the whole engine (and with it Stop, approvals and every task) down.
const survive = (what: string) => (e: unknown) => { try { say({ type: "protocol.error", ...failure(e), reason: `Something went wrong in the background. ${PRODUCT} kept running.`, line: what }); } catch { /* nowhere to say it */ } };
process.on("unhandledRejection", survive("unhandledRejection"));
process.on("uncaughtException", survive("uncaughtException"));

/** A group that has just been switched off stops its tools here: Flow ends the tasks and checks that are running, Guide the
 *  lessons and Show me, Voice what Prompt help, the error explainer and Second Look were reading. (The shell stops its own: the
 *  microphone, speech, the pointer, a conversion.) What they made stays, and Undo of it still works. */
function stopGroups(groups: string[]) { interrupts.stopGroups(stopGroupsFor(groups)); }

function dispatch(cmd: Command) {
  // The app asks "are you alive?" and the Stop key depends on the answer, so this is answered before anything else.
  // The answer names the ping it answers (must fix 12): the Stop key waits for its own, never for just any event.
  if (cmd.type === "runner.ping") { say({ type: "runner.pong", ping: cmd.id }); return; }
  // The plan on this Mac, from the shell only (a page cannot send it). It changes what the next command may start; nothing
  // running is stopped, slowed or changed.
  if (cmd.type === "plan.state") { plan.setState(cmd); return; }
  // The shell's Google accounts (M21): kept in memory for the Google tools; nothing is said back, and no token is ever logged.
  if (cmd.type === "google.accounts") { setGoogleAccounts(cmd.accounts); return; }
  // M123 slice 5: a receipt shared as a link, on the person's tap only, with the Squibby sign in (never a Claude key).
  // M124: teams, on the person's press only.
  if (cmd.type === "team.show") { const wantReceipts = cmd.receipts === true; void (async () => { const r = await team.refresh(); const rec = wantReceipts && r.ok ? await team.receipts() : null; sayTeam({ ...(rec && rec.ok ? { receipts: rec.j.receipts } : {}), ...(r.ok || r.reason === "none" ? {} : lastOf("show", r)) }); })(); return; }
  if (cmd.type === "team.make") { const c = cmd; void team.make(c.name, c.me).then((r) => sayTeam({ ...lastOf("make", r), ...(r.ok ? { invite: r.invite } : {}) })); return; }
  if (cmd.type === "team.join") { const c = cmd; void team.join(c.invite, c.me).then((r) => sayTeam(lastOf("join", r))); return; }
  if (cmd.type === "team.leave") { void team.leave().then((r) => sayTeam(lastOf("leave", r))); return; }
  if (cmd.type === "team.share") { team.setShare(cmd.on); sayTeam({ last: { ok: true, did: "share" } }); return; }
  if (cmd.type === "team.rules") { const rules = cmd.rules; void team.setRules(rules).then(async (r) => { if (r.ok) await team.refresh(); sayTeam(lastOf("rules", r)); }); return; }
  if (cmd.type === "team.invite") { void team.newInvite().then((r) => sayTeam({ ...lastOf("invite", r), ...(r.ok ? { invite: r.j.invite } : {}) })); return; }
  if (cmd.type === "team.remove") { const name = cmd.name; void team.remove(name).then(async (r) => { if (r.ok) await team.refresh(); sayTeam(lastOf("remove", r)); }); return; }
  if (cmd.type === "receipt.shares") { say({ type: "receipt.shared", links: receiptLinks.list() }); return; }
  if (cmd.type === "receipt.share") { void receiptLinks.share(cmd.html, cmd.title).then((r) => say({ type: "receipt.shared", links: receiptLinks.list(), last: r.ok ? { ok: true, url: r.url, expiresAt: r.expiresAt } : { ok: false, reason: r.reason, ...(r.say ? { say: r.say } : {}) } })); return; }
  if (cmd.type === "receipt.unshare") { const link = cmd.link; void receiptLinks.remove(link).then((r) => say({ type: "receipt.shared", links: receiptLinks.list(), last: r.ok ? { ok: true, removed: link } : { ok: false, reason: r.reason } })); return; }
  // After a key is saved the app asks again who we are signed in as.
  if (cmd.type === "auth.check") { void announceAuth(); return; }
  // The settings line from the shell: each value checked again, names (never values) in the answer.
  if (cmd.type === "settings.apply") {
    const before = offNow((k) => runnerSettings.get(k));
    say({ type: "settings.applied", ...runnerSettings.apply(plan.admit(cmd) as typeof cmd) });
    // M74: the person's own Files never sent to Claude, on top of the built in .env and key rule (secretfiles.ts).
    setOwnSecretPatterns(runnerSettings.get("privacy.neverSend"));
    stopGroups(newlyOff(before, offNow((k) => runnerSettings.get(k))));
    // The review watches the project this line names, and only while review.mode is not off and Flow is on.
    review.setProject(cmd.project);
    return;
  }
  // A tool whose group is switched off does nothing (F20): the shell refuses it first, and this is the second check.
  const off = refusal((k) => runnerSettings.get(k), cmd);
  if (off) { say({ type: "protocol.error", reason: off, line: cmd.type }); return; }
  // A counted fix or a Pro feature the plan does not cover is not started (plan.ts says plan.limit). Everything that stops,
  // undoes, approves or checks is never gated.
  const admitted = plan.admit(cmd);
  if (!admitted) return;
  cmd = admitted;
  // Home opened or the ask box got the keyboard: read the Claude binary through once (nothing is run or sent). How long it
  // took goes to the log, never anything else.
  if (cmd.type === "engine.warm") { void warmer.warm().then((r) => { if (r.read) process.stderr.write(`warm: read the Claude binary (${Math.round(r.bytes / 1048576)} MB) in ${r.ms} ms\n`); }); return; }
  if (cmd.type === "browser.check") { browser.status(); return; }
  if (cmd.type === "browser.install") { const p = browser.install().finally(() => inflight.delete(p)); inflight.add(p); return; }
  if (cmd.type === "doctor.check") { void doctor().then((items) => say({ type: "doctor.report", items })).catch((e: Error) => say({ type: "protocol.error", ...failure(e, cmd.type), reason: `${PRODUCT} could not check this Mac. Try again.` })); return; }
  if (cmd.type.startsWith("metrics.")) {
    if (cmd.type === "metrics.set") metrics.setEnabled(cmd.enabled);
    else if (cmd.type === "metrics.note") { metrics.note(cmd.name); return; }
    else if (cmd.type === "metrics.erase") metrics.erase();
    say({ type: "metrics.summary", ...metrics.summary() });
    return;
  }
  // Watch routines: the schedule and the checks live in watch.ts; the group switch was checked above.
  if (cmd.type.startsWith("watch.")) { const p = Promise.resolve(watches.handle(cmd)).catch((e: Error) => say({ type: "protocol.error", ...failure(e, cmd.type) })).finally(() => inflight.delete(p)); inflight.add(p); return; }
  metrics.observeCommand(cmd);
  // Stop everything (rule 11): every part in the one registry, the runner's own included. Nothing else is started for it.
  if (cmd.type === "agent.interruptAll") { const p = interrupts.stopEverything().finally(() => inflight.delete(p)); inflight.add(p); return; }
  // M58 (feature 9): the key practice's pretend AI (not the engine's own work, so the review looks at it) and its fixed fix
  // (the engine's own work, with a safety copy first). No model, no cost.
  if (cmd.type === "practice.key") {
    const c = cmd;
    const p = practiceKeyStep(c, {
      say, cannotReview: (x) => review.cannotReview(x), ready: () => review.ready(), busy: (x) => runner.busyIn(x),
      review: (x) => review.handle({ v: PROTOCOL_VERSION, id: `${c.id}-review`, type: "review.now", project: x }),
      snapshot: (x, label) => runner.checkpointsFor(x).snapshot(label), own: (x, work) => ownWork(x, work, "practice.key"),
    }).catch((e: Error) => say({ type: "protocol.error", ...failure(e, c.type) })).finally(() => inflight.delete(p));
    inflight.add(p);
    return;
  }
  // M114: the person's press on a card for their own AI tool's ask. A press that cannot be honoured leaves the ask waiting
  // (the card stays, and the tool still asks in its own window when the wait ends).
  if (cmd.type === "toolask.answer") { toolAsks.answer(cmd); return; }
  // M115: Go to, only on the person's press; the engine already knows the app (the page names none).
  // M115 review: never awaited here, so hooks, asks and the feed go on while the Mac brings the app forward (or asks its
  // Automation question on the first press).
  if (cmd.type === "tool.jump") {
    const c = cmd;
    const p = sessionWhere.jump(resolve(c.project), c.tool).catch((): JumpResult => ({ ok: false, why: "failed" })).then((r) => say({ type: "tool.jumped", project: c.project, tool: c.tool, ...r })).finally(() => inflight.delete(p));
    inflight.add(p);
    return;
  }
  if (cmd.type === "donesignal.anyLine") {
    try { say({ type: "donesignal.anyLine", project: cmd.project, line: doneSignals.anyLine(cmd.project) }); } catch (e) { say({ type: "protocol.error", ...failure(e as Error, cmd.type) }); }
    return;
  }
  if (cmd.type === "donesignal.show" || cmd.type === "donesignal.add" || cmd.type === "donesignal.remove") {
    try {
      const done = cmd.type === "donesignal.add" ? doneSignals.add(cmd.project, cmd.tool, cmd.hook ?? "done") : cmd.type === "donesignal.remove" ? doneSignals.remove(cmd.project, cmd.tool, cmd.hook ?? "done") : null;
      // M78: the start hook prints a file: it is written as the hook goes in, and removed with the index as it goes out.
      if (cmd.type === "donesignal.add" && cmd.hook === "start") sessionNotes.refresh(cmd.project);
      // M108: removing one tool's start hook keeps another tool's file; refresh drops only what no tool prints any more.
      if (cmd.type === "donesignal.remove" && cmd.hook === "start") sessionNotes.refresh(cmd.project);
      doneState(cmd.project, doneSignals.state(cmd.project), done?.problem);
    } catch (e) { say({ type: "protocol.error", ...failure(e as Error, cmd.type) }); }
    return;
  }
  // M101: Put these files back is the review's own (it runs as the engine's own work there, review.around).
  if (cmd.type === "review.now" || cmd.type === "review.dismiss" || cmd.type === "review.fix" || cmd.type === "review.undoPlan" || cmd.type === "review.undo") { const p = review.handle(cmd).catch((e: Error) => say({ type: "protocol.error", ...failure(e, cmd.type) })).finally(() => inflight.delete(p)); inflight.add(p); return; }
  const c = cmd;
  const work = c.type.startsWith("walk.") ? walks.handle(c as never) : c.type.startsWith("assist.")
    ? (assist ? assist.handle(c) : Promise.resolve(say({ type: "protocol.error", ...failure("Prompt help and Show me how are not available in this mode", c.type) })))
    : OWN_WORK.has(c.type) ? ownWork(ownProject(c), () => runner.handle(c), c.type) : runner.handle(c);
  // M57 feature 7: a press of "Don't flag this kind here again" is recorded once its line is in memory; a line forgotten,
  // edited or erased ends its silence.
  if ((c.type === "memory.add" || c.type === "memory.forget" || c.type === "memory.edit" || c.type === "memory.erase") && c.scope === "project") {
    const after = () => { try { if (c.type === "memory.add") silences.pressed(c.project, c.text, projectLines(c.project)); else silences.prune(c.project, projectLines(c.project)); } catch { /* the safe side: nothing silenced */ }
      try { if (c.type === "memory.add") told.pressed(c.project, c.text, projectLines(c.project)); else told.prune(c.project, projectLines(c.project)); } catch { /* the safe side: nothing silenced */ } };
    void work.then(after, after);
  }
  const p = work.catch((e: Error) => say({ type: "protocol.error", ...failure(e, cmd.type) })).finally(() => inflight.delete(p));
  inflight.add(p);
}

/** The project a command of the engine's own work is in: its own, or for an approved plan the plan's. */
function ownProject(cmd: Command): string | undefined {
  const named = (cmd as { project?: unknown }).project;
  if (typeof named === "string" && named) return named;
  const agent = (cmd as { agent?: unknown }).agent;
  return typeof agent === "string" ? runner.projectOf(agent) : undefined;
}

function takeKey(line: string): boolean {
  try {
    const j = JSON.parse(line) as { type?: string; key?: unknown; fresh?: unknown };
    if (j.type !== "auth.key") return false;
    heldKey.set(typeof j.key === "string" ? j.key : null);
    // A key the person just saved is checked once with Anthropic (free, keytest.ts), so setup can say whether it works.
    if (j.fresh === true && typeof j.key === "string") { const k = j.key.trim(); void announceAuth().then(async () => say({ type: "auth.status", method: "api_key", source: "keychain", tested: await testKey(k) })); return true; }
  } catch { say({ type: "protocol.error", ...failure("the key from the app could not be read") }); return false; }
  void announceAuth();
  return true;
}

async function main() {
  let buf = "";
  const dec = new TextDecoder();
  for await (const chunk of Bun.stdin.stream()) {
    buf += dec.decode(chunk, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      // The key handoff, parsing and a throw in one command are all handled line by line (pump.ts, must fix 12): one
      // command that goes wrong is said for that command, and the next one is still read.
      pumpLine(line, { takeKey, dispatch, say });
    }
  }
  // The app closed the pipe: stop everything, let receipts finish, then exit.
  // Everything in the Stop registry stops, then closes what it watches (a real download runs in its own process group, so
  // it is ended and waited for, never left behind).
  const closing = interrupts.shutdown();
  inflight.add(closing);
  void releaseShotDrive();
  await Promise.allSettled([...inflight]);
  await runner.background();   // pictures being made stop their servers and delete their private copies first
}

await main();
process.exit(0);
