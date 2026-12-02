// Companion protocol, version 1. One JSON object per line.
// Commands go app -> runner. Events go runner -> app. Lines with an unknown
// version, an unknown type, or missing fields are refused, never guessed.
import { moneyReportOk, type MoneyPart } from "./money.ts";
export * from "./money.ts";

export const PROTOCOL_VERSION = 1 as const;

export type Envelope = { v: 1; id: string; ts?: string; project?: string; agent?: string };

// files and images: what the person dragged onto Home or pasted into the ask box (runner/src/attach.ts has the rules, and
// the engine checks them again): text and code files, secrets already hidden, and PNG or JPEG pictures. Sent only with Start.
export type AgentStart = Envelope & {
  type: "agent.start"; project: string; agent: string; mode: "drive" | "rescue" | "research" | "ship";
  prompt: string; model: string; budgetUsd: number; offTheRecord?: boolean;
  files?: { name: string; text: string }[]; images?: { name: string; mediaType: "image/png" | "image/jpeg"; base64: string }[];
  // practice: the practice project this task fixes (an id in app/sample/practices.json). The engine only echoes it on the
  // task's checkpoint.created and receipt, so the page knows that receipt is the practice's own. M77b: in a project whose
  // database had a table open before the task, it also has the proof run the database access check again.
  practice?: string;
};
// A follow up on the agent's last task (text: what is still wrong), or Try again (retry: the same request again, with
// what failed). Either runs as a new checked task that carries on the last task's conversation. It names the project, so the
// app holds it to the folder the person chose; the runner refuses it for any other project.
export type AgentSend = Envelope & { type: "agent.send"; agent: string; project: string; text?: string; retry?: boolean };
// release: the person put aside what the agent was waiting on them for (Cancel on a plan, Close on an answer). Only when
// nothing runs for the agent, it rests again and a plan waiting for approval is dropped; it never stops anything.
export type AgentInterrupt = Envelope & { type: "agent.interrupt"; agent: string; release?: boolean };
export type AgentInterruptAll = Envelope & { type: "agent.interruptAll"; reason: string };
/** M85: scope "project" is Always allow for this project: the card offered it (approval.request always). The engine then
 *  adds the house rule line to the rules file as it is on disk (never a page's copy of the list) and lets this one go; a
 *  line it cannot save makes the answer Allow once (approval.resolved always). */
export type ApprovalResolve = Envelope & { type: "approval.resolve"; approval: string; decision: "allow" | "deny"; scope: "once" | "task" | "project" };
export type CheckpointRestore = Envelope & { type: "checkpoint.restore"; project: string; checkpoint: string; force?: boolean };
// "Put those back too": after an Undo left some of the person's own files alone, a second, confirmed press puts the old versions
// back over them (their versions are saved aside first). `files` may only name files that Undo left alone; without it, all of them.
export type CheckpointPutBack = Envelope & { type: "checkpoint.putBack"; project: string; checkpoint: string; confirm: true; files?: string[] };

export type AssistPrompt = Envelope & { type: "assist.prompt"; req: string; app: string; target: string; text: string; style: "full" | "light"; answer?: string; noQuestion?: boolean };
// screens: when Show me looked at more than one screen (2 to 4), one picture each, the screen the mouse pointer is on first
// (its ref is the same as image.ref). label is "Screen N of M"; the engine sends only that exact shape to the model.
// app: the id of the app in front when the picture was taken (the shell reads only the id, on the key press), so the engine
// can answer as a tutor for an everyday app (showme.everydayTutor). Never sent to the model as it is. The shell leaves it out
// of an everyday look (mode), which has its own instructions and is told only the kind of app in front (everyday.rs).
export type AssistLocate = Envelope & { type: "assist.locate"; req: string; question: string; image: { ref: string; w: number; h: number }; ocr?: { id: string; text: string; box: number[]; screen?: number }[]; walkthrough?: boolean; screens?: { ref: string; w: number; h: number; label: string }[]; app?: string; mode?: LocateMode | "label"; before?: SheetCode;
  /** M86, Label it (mode "label"): the setup page the shell read from the front window's title only (labels.rs), for its checklist. */
  guide?: (typeof LABEL_GUIDES)[number] };
// mode: an everyday stuck moment (the hero key with no project, or with an app in front that is not a code tool). "everyday"
// asks what is wrong and the first steps of the fix; "recheck" looks again to say whether it is gone (runner/src/everyday.ts).
// before: with "recheck" only, the spreadsheet error code the first look read on the screen (the Mac's text reader), so the
// look again can say fixed only when that code is no longer read. Only the codes of the runner's table.
export type LocateMode = "everyday" | "recheck";
/** M86, Label it: the setup pages with a checklist (runner/src/labelit.ts CHECKLISTS, app/src-tauri/src/labels.rs). */
export const LABEL_GUIDES = ["supabase", "stripe", "vercel", "clerk", "firebase", "github"] as const;
/** M87: the four parts of Why is live broken?, their states, and every reason each may give (runner/src/ship/livecheck.ts).
 *  Every sentence a person reads for them is in app/src/strings.ts. */
export const LIVE_PARTS = ["env", "stripe", "pages", "database"] as const;
export const LIVE_STATES = ["ok", "problem", "skipped", "could_not"] as const;
export const LIVE_WHY = {
  env: ["all_present", "missing", "no_cli", "not_signed_in", "not_linked", "none_in_code", "unreadable", "timed_out", "said_no", "stopped", "failed"],
  stripe: ["delivering", "failing", "disabled", "no_endpoint_here", "no_endpoints", "endpoint_unknown", "no_cli", "not_signed_in", "not_used", "no_permission", "unreadable", "timed_out", "said_no", "stopped", "failed"],
  pages: ["all_need_sign_in", "open", "unreachable", "no_address", "no_private_pages", "no_browser", "stopped", "failed"],
  database: ["protected", "open", "not_used", "unsure", "failed"],
} as const;
/** names: value names, event kinds, page paths or table names, never a value. more: names read with a fallback in the code
 *  (env), or the webhook addresses read (stripe). where: the file and line reading each missing value. */
export type LivePart = { id: (typeof LIVE_PARTS)[number]; state: (typeof LIVE_STATES)[number]; why: string; names?: string[]; more?: string[]; count?: number; at?: string; where?: { name: string; file: string; line: number }[]; mode?: "live" | "test"; detail?: string };
/** M86: a label's tone, drawn in its meaning colour: info (what it is), look (worth a look for the question), risk. */
export const LABEL_TONES = ["info", "look", "risk"] as const;
export type ScreenLabel = { x: number; y: number; box?: { x: number; y: number; w: number; h: number }; label: string; note?: string; tone: (typeof LABEL_TONES)[number] };
/** M86, Label it's answer: up to 8 labels as data, each a point in the picture's pixels (the pointer's screen), at most 4
 *  words, an optional one line note. The shell checks them again before the overlay draws them; nothing is clicked. */
export type AssistLabels = Envelope & { type: "assist.labels"; req: string; labels: ScreenLabel[]; guide?: (typeof LABEL_GUIDES)[number]; usdEstimate: number };
export const SHEET_CODES = ["#REF!", "#VALUE!", "#DIV/0!", "#N/A", "#NAME?", "circular reference"] as const;
export type SheetCode = (typeof SHEET_CODES)[number];
export type AssistImage = Envelope & { type: "assist.image"; ref: string; mediaType: "image/jpeg" | "image/png"; base64: string; w: number; h: number };
export type AssistCancel = Envelope & { type: "assist.cancel"; req: string };

export type RunnerPing = Envelope & { type: "runner.ping" };
/** The Google accounts connected (M21, from the shell only): who, for which apps, and a short lived access token each. */
export type GoogleAccounts = Envelope & { type: "google.accounts"; accounts: { label: string; email: string; apps: string[]; token: string; expiresInSecs: number }[] };
export type ShipCheck = Envelope & { type: "ship.check"; project: string; runChecks?: boolean; confirm?: string[] };
// offTheRecord: the Off the record box was ticked. Nothing is learned or told from memory, no conversation is saved, Research
// files no notes, and the steps of a Rescue plan run off the record too.
export type ResearchAsk = Envelope & { type: "research.ask"; project: string; agent: string; question: string; model: string; budgetUsd: number; offTheRecord?: boolean };
export type RescueDiagnose = Envelope & { type: "rescue.diagnose"; project: string; agent: string; model: string; budgetUsd: number; offTheRecord?: boolean };
export type DrivePlan = Envelope & { type: "drive.plan"; project: string; agent: string; goal: string; model: string; budgetUsd: number; offTheRecord?: boolean };
export type DriveApprove = Envelope & { type: "drive.approve"; agent: string; steps: string[] };
// M58: the fixed ladder adds "research" (look up this exact error, only when Let tasks search the web is on) and
// "lastWorking" (put the files back to the last version whose checks passed, then plan; the page asks first).
export type LoopChoose = Envelope & { type: "loop.choose"; agent: string; choice: "different" | "stop" | "research" | "lastWorking" };
export type DrivePause = Envelope & { type: "drive.pause"; agent: string; reason: "editor" | "terminal" | "you" };
export type DriveResume = Envelope & { type: "drive.resume"; agent: string };
export type TasksList = Envelope & { type: "tasks.list"; project: string };
// M58: star or name a save point (kept in the shadow store's own notes, never the project, never git). A starred or named
// save is never pruned. name: at most 40 characters, cleaned; "" takes the name away.
export type CheckpointMark = Envelope & { type: "checkpoint.mark"; project: string; checkpoint: string; star?: boolean; name?: string };
export type MemoryScope = "project" | "profile";
export type MemoryList = Envelope & { type: "memory.list"; project: string };
export type MemoryForget = Envelope & { type: "memory.forget"; project: string; scope: MemoryScope; line: string };
export type MemoryEdit = Envelope & { type: "memory.edit"; project: string; scope: MemoryScope; line: string; text: string };
export type MemoryPause = Envelope & { type: "memory.pause"; project: string; paused: boolean };
export type MemoryErase = Envelope & { type: "memory.erase"; project: string; scope: MemoryScope };
export type MemoryExport = Envelope & { type: "memory.export"; project: string };
export type MemoryAgents = Envelope & { type: "memory.agents"; project: string; answer: "yes" | "no" | "remove" };
/** M78: put back the lines of a notes export (memory.exported's text, saved by the person) after their yes on the page
 *  that showed how many lines it holds. Nothing is removed; every line passes the memory filter again. */
export type MemoryRestore = Envelope & { type: "memory.restore"; project: string; text: string; confirm: true };
/** M78: the start block on the Memory page (memory.state.start): exactly what Claude Code is handed as a session starts,
 *  each line with its kind and source, and the memory line's id for Forget (a house rule has none). */
export const START_KINDS = ["rule", "decision", "failed", "note", "code"] as const;
export type StartLine = { kind: (typeof START_KINDS)[number]; text: string; source: string; date: string; id?: string };
/** M108 review: memory.state.start.forms, what each AI tool set up here is handed as a session starts: the tool and exactly
 *  the text of its start file, before any JSON around it. One per tool, in the engine's order; absent from an older engine. */
export type StartForm = { tool: DoneSignalTool; text: string };
export type RecapAsk = Envelope & { type: "recap.ask"; project: string; since: string };
// Watch routines (F21): a watch is one project, one kind of read only check, a target and a schedule. They run only while
// the engine runs and never call Claude. Every one names the project, so the app holds it to the folder the person chose.
// schedule: "5m", "15m", "30m", "1h" or "daily@9" (an hour from 0 to 23); nothing shorter than 5 minutes exists. target: the
// web address, for a site_up watch only.
export const WATCH_KINDS = ["site_up", "deploy_status", "ci_status", "project_checks"] as const;
export type WatchKind = (typeof WATCH_KINDS)[number];
export const WATCH_STATES = ["ok", "failing", "unknown", "paused"] as const;
export type WatchStateName = (typeof WATCH_STATES)[number];
export type WatchAdd = Envelope & { type: "watch.add"; project: string; kind: WatchKind; schedule: string; target?: string };
export type WatchList = Envelope & { type: "watch.list"; project: string };
export type WatchRemove = Envelope & { type: "watch.remove"; project: string; watch: string };
export type WatchPause = Envelope & { type: "watch.pause"; project: string; watch: string; paused: boolean };
export type WatchCheck = Envelope & { type: "watch.check"; project: string; watch: string };
// Fix it from a failed watch: asks for the evidence (read only, through the person's own tools). The page then starts a normal
// task with it, on the person's press; the engine never starts one by itself.
export type WatchFix = Envelope & { type: "watch.fix"; project: string; watch: string };
// Where was I: what you were doing, what is unfinished, what changed since, and one next step. since: when the person was
// last here (ISO), if the page knows.
export type WhereWasI = Envelope & { type: "where.was.i"; project: string; since?: string };
// Explain after a task (the setting explain.mode, T16): off, two short reasons, or the reasons and a quick check question.
// Only the shell sends explain.set; the engine keeps the choice in memory-settings.json.
export const EXPLAIN_MODES = ["off", "reasons", "reasonsAndQuestion"] as const;
export type ExplainMode = (typeof EXPLAIN_MODES)[number];
export type ExplainSet = Envelope & { type: "explain.set"; project: string; mode: ExplainMode };
export type ShipPreview = Envelope & { type: "ship.preview"; project: string };
export type ShipLive = Envelope & { type: "ship.live"; project: string; url: string; confirm: true };
export type ShipRollback = Envelope & { type: "ship.rollback"; project: string; confirm: true };
/** M58 (UI 13): the person pressed Sign in to Vercel. The engine runs their own `vercel login` as a visible step; it never
 *  reads, stores or passes the login. Only on this press, never at launch or on a timer. */
export type ShipSignIn = Envelope & { type: "ship.signIn"; project: string; /** true: end a sign in that is still waiting (the review of 5 Nov) */ stop?: boolean };
/** M87: Why is live broken?, on the person's press only, read only. url: the live address the person typed, when Squibby
 *  does not know it (a plain https address). */
export type ShipWhyLive = Envelope & { type: "ship.whyLive"; project: string; url?: string };
/** M89: a job kept for after the usage reset (runner/src/savedjobs.ts). kind job: a request for Hand Squibby the job, with
 *  its words. kind rescue: Rescue, which needs no words. resetsAt: when the limit said it resets, if it said. Never sent
 *  off the record. */
export const SAVED_JOB_KINDS = ["job", "rescue"] as const;
export const MAX_SAVED_JOB_CHARS = 4000;
export type JobsSave = Envelope & { type: "jobs.save"; project: string; kind: (typeof SAVED_JOB_KINDS)[number]; prompt: string; resetsAt?: string };
export type JobsList = Envelope & { type: "jobs.list"; project: string };
export type JobsDrop = Envelope & { type: "jobs.drop"; project: string; job: string };
/** M95: the light tutor in Learn (runner/src/memory/learned.ts). The kinds of problem the person has met and handled, from
 *  explicit signals inside Squibby only (rule 15): a practice project finished, an Explain check question answered right
 *  (a wrong answer is kept as missed, only to suggest what to practise next), a Your turn change of their own that the
 *  checks proved, and a problem a review found that a later change fixed and the person kept. Only a kind, a source and a
 *  day: never words, a file, a path or a score (rule 16). */
export const LEARNED_KINDS = ["key_in_code", "missing_setting", "broken_link", "renamed_file", "open_table", "failing_request", "weakened_check", "done_not_done", "other"] as const;
export type LearnedKind = (typeof LEARNED_KINDS)[number];
export const LEARNED_SOURCES = ["practice", "check", "yourTurn", "review"] as const;
export type LearnedSource = (typeof LEARNED_SOURCES)[number];
/** The kind of problem each practice project is about (an id in app/sample/practices.json). */
export const PRACTICE_LEARNED: Readonly<Record<string, LearnedKind>> = { signup: "failing_request", setting: "missing_setting", route: "broken_link", import: "renamed_file", "open-table": "open_table", key: "key_in_code" };
/** The most signals kept; the oldest go first. */
export const MAX_LEARNED = 500;
export type LearnedSignal = { kind: LearnedKind; source: LearnedSource; date: string; missed?: true };
export type TutorList = Envelope & { type: "tutor.list" };
/** From the page, on the person's own press: a practice finished, or the answer to an Explain check question (the engine
 *  knows the kind from its own explanation of that checkpoint; the page never says one). */
export type TutorNote = Envelope & { type: "tutor.note"; project: string; source: "practice" | "check"; practice?: string; checkpoint?: string; right?: boolean };
/** Forget one line (part learned) or what a suggestion was made from (part missed). */
export type TutorForget = Envelope & { type: "tutor.forget"; kind: LearnedKind; part: "learned" | "missed" };
/** M58 (feature 9): the key practice, on the person's press. write: the practice's pretend AI writes its made up key into the
 *  copy (then the review looks at once, by its rules alone); fix: the fixed fix moves it to .env.local, with a safety copy
 *  first. Only in a practice copy of the key practice (runner/src/practicekey.ts); no model, no cost. */
export type PracticeKey = Envelope & { type: "practice.key"; project: string; step: "write" | "fix" };
/** M75 (roadmap 19, F30): the done signal of another AI tool in this project (runner/src/donesignal.ts). show: what is set
 *  up and what would be written; add: the person said yes on the card that showed exactly that (confirm must be true);
 *  remove: one press takes Squibby's own entry out again. */
/** M115: and Copilot CLI, OpenCode, Amp, Cline, Kiro, Zed, Junie, the JetBrains AI Assistant, Xcode and any (the open tag). */
export const DONE_SIGNAL_TOOLS = ["claude", "codex", "cursor", "copilot", "antigravity", "gemini", "windsurf", "copilotcli", "opencode", "amp", "cline", "kiro", "zed", "junie", "jetbrains", "xcode", "any"] as const;
export type DoneSignalTool = (typeof DONE_SIGNAL_TOOLS)[number];
/** M115 review: the tools that are an app of their own (an editor). With no session seen yet, Go to opens that app on the
 *  project by its bundle id (protocol/aitools.json apps[0]; runner/src/jump.ts), so the notch offers Go to for them at once
 *  (app/src/goTo.ts). A tool that runs in a terminal has no app to guess: its Go to waits for one of its hooks. */
export const OWN_APP_TOOLS: readonly DoneSignalTool[] = ["cursor", "copilot", "windsurf", "antigravity", "kiro", "zed", "xcode"];
/** M77 (the safety net): which hook. done: the Stop hook (M75). guard: Claude Code's PreToolUse hook on Bash, so Squibby can
 *  take a snapshot before a destructive command (runner/src/guard.ts). waiting: Claude Code's Notification hook, so the
 *  notch can say Claude is waiting for the person. Absent means done. */
/** M113: feed, the live feed hook after an edit (runner/src/donesignal.ts). */
/** M114: approve (Claude Code's and Codex's PermissionRequest) and answer (Claude Code's AskUserQuestion), so the person
 *  can answer from the notch (runner/src/toolask.ts). */
/** M115: watch, for a tool with no hooks (nothing is written in the project; the live feed fills in from the folder). */
export const HOOK_KINDS = ["done", "guard", "waiting", "start", "feed", "approve", "answer", "watch"] as const;
export type HookKind = (typeof HOOK_KINDS)[number];
export type DoneSignalShow = Envelope & { type: "donesignal.show"; project: string };
export type DoneSignalAdd = Envelope & { type: "donesignal.add"; project: string; tool: DoneSignalTool; confirm: true; hook?: HookKind };
export type DoneSignalRemove = Envelope & { type: "donesignal.remove"; project: string; tool: DoneSignalTool; hook?: HookKind };
/** M115: the open tag's one line for this project (runner/src/donesignal.ts anyLine), for Your AI tools' Copy. */
export type DoneSignalAnyLine = Envelope & { type: "donesignal.anyLine"; project: string };
/** M115: the person's press on Go to: the engine brings the app the tool's session runs in to the front (runner/src/jump.ts).
 *  Names no app and no path: the engine already knows where the session runs. */
export type ToolJump = Envelope & { type: "tool.jump"; project: string; tool: DoneSignalTool };
/** M114: the person's press on a card in the notch for their own AI tool's ask (runner/src/toolask.ts). allow, always and
 *  deny answer a permission request (always only where the card showed a rule); answer picks a choice of each question by
 *  its place (picks[i] for question i); tool hands the ask back to the tool's own window. Names no folder. */
export const TOOL_ASK_CHOICES = ["allow", "always", "deny", "tool", "answer"] as const;
export type ToolAskAnswer = Envelope & { type: "toolask.answer"; ask: string; choice: (typeof TOOL_ASK_CHOICES)[number]; picks?: number[][] };
/** M75: the answer to the cost pause card. keep: go on (asked again only at twice the line); stop: end the task as a stop;
 *  undo: end it, then put the files back to the task's own safety copy. */
export const COST_CHOICES = ["keep", "stop", "undo"] as const;
export type CostChoose = Envelope & { type: "cost.choose"; agent: string; choice: (typeof COST_CHOICES)[number] };
/** M75 (M58 A4): the person's answer to a sign in wall in a task's check. open: open the visible window on the page;
 *  continue: the person signed in there, check again with that sign in; skip: keep the gap; getBrowser: download the
 *  visible browser first (only on this press). */
export const SIGN_IN_CHOICES = ["open", "continue", "skip", "getBrowser"] as const;
export type ProofSignIn = Envelope & { type: "proof.signIn"; agent: string; choice: (typeof SIGN_IN_CHOICES)[number] };
export type AuthCheck = Envelope & { type: "auth.check" };
export type MemoryAdd = Envelope & { type: "memory.add"; project: string; scope: MemoryScope; text: string; source: string };
export type DoctorCheck = Envelope & { type: "doctor.check" };
/** first: the first run's first check of the real project (M49): installs are set to ask (auto is held to ask), on the
 *  usual approval card. Without it, Point at the problem never installs and never asks. */
export type ProblemFind = Envelope & { type: "problem.find"; project: string; agent: string; first?: boolean };
export type DiagramAsk = Envelope & { type: "diagram.ask"; project: string; question: string; problem?: { kind?: string; file?: string; line?: number; message?: string }; /** M33: a drawn picture (sketch.ts) instead of boxes and arrows. */ style?: "sketch" };
export type ProjectInspect = Envelope & { type: "project.inspect"; project: string };
export type ProjectInstall = Envelope & { type: "project.install"; project: string };
export type ProjectClone = Envelope & { type: "project.clone"; url: string; parent: string };
// Walkthroughs: lessons are data files; the runner keeps the place, the app draws the ring and notices the click.
export type WalkList = Envelope & { type: "walk.list"; project: string };
export type WalkStart = Envelope & { type: "walk.start"; project: string; lesson: string; fresh?: boolean };
// clicked and done_for_you come from the ring (the person's click there, or Do it for me). pressed is the person's own "I did
// it" on the card. A ring click is not the moment of proof (it points at where a value comes from, before it is saved), so on
// a step the project proves only pressed can count it as not working; a click it cannot prove yet gets walk.wait.
export type WalkActed = Envelope & { type: "walk.acted"; walk: string; index?: number; how: "clicked" | "done_for_you" | "pressed" };
export type WalkAnswer = Envelope & { type: "walk.answer"; walk: string; index?: number; worked: boolean };
export type WalkSkip = Envelope & { type: "walk.skip"; walk: string; index?: number };
export type WalkStop = Envelope & { type: "walk.stop"; walk: string };
// Beta numbers: counts per day on this Mac, off unless turned on, never any content.
export type MetricsSet = Envelope & { type: "metrics.set"; enabled: boolean };
export type MetricsNote = Envelope & { type: "metrics.note"; name: string };
export type MetricsShow = Envelope & { type: "metrics.show" };
export type MetricsErase = Envelope & { type: "metrics.erase" };
// The browser check (F14): ask whether the hidden browser is set up, and download it once when the person presses the button.
// Neither names a folder or an address: the engine always downloads Playwright's own browser into Companion's own folder.
export type BrowserCheck = Envelope & { type: "browser.check" };
export type BrowserInstall = Envelope & { type: "browser.install" };
// The daily spending limit (an estimate of the person's own Claude use, per project per day): shown and changed in Settings.
export type SpendingShow = Envelope & { type: "spending.show"; project: string };
export type SpendingSet = Envelope & { type: "spending.set"; project: string; limitUsd: number };
// Which task broke it: check earlier saved versions of the project in a private copy (never the project itself) and name the
// first task after which the failing check fails. Undoing just that task needs "confirm": true and the task that was found.
export type BisectStart = Envelope & { type: "bisect.start"; project: string; agent: string };
export type BisectUndo = Envelope & { type: "bisect.undo"; project: string; checkpoint: string; confirm: true };
// The error explainer: text the person selected in another app, read on the hotkey (Rust sends it, never a page). The runner
// hides secrets in it before it goes anywhere.
export type ErrorExplain = Envelope & { type: "error.explain"; req: string; app: string; text: string; project?: string };
// Second Look (M14): an AI answer the person selected in another app, read on its hotkey with the light first (Rust sends it,
// never a page). The runner hides secrets in it before it goes anywhere, and never logs it.
export type SecondLookCheck = Envelope & { type: "secondlook.check"; req: string; app: string; text: string; project?: string };
// Your turn (F16, F17): after a fix that made the same small change in two places, the person asks to make the second one
// themselves (try), then asks for the proof ladder on their own change (check). Each names the task's receipt checkpoint.
export type TeachTry = Envelope & { type: "teach.try"; project: string; checkpoint: string };
export type TeachCheck = Envelope & { type: "teach.check"; project: string; agent: string; checkpoint: string };
// A zero cost warm up (runner/src/warm.ts), sent by the page when Home opens or the ask box gets the keyboard: the engine
// reads the bundled Claude binary through once so the first task starts sooner. Nothing is run, sent or spent. Names nothing.
export type EngineWarm = Envelope & { type: "engine.warm" };
// The settings the engine applies (the registry, protocol/settings.json, T16): only the shell sends it, as the first line
// after every start, after each change the engine applies, and when the project folder changes. values: every setting the
// engine applies that is not its usual value (a missing name is its usual value); projectValues: the named project's own.
// Each one replaces the one before. The engine checks every value again and keeps them in memory only.
export type SettingsApply = Envelope & { type: "settings.apply"; values: Record<string, unknown>; project?: string; projectValues?: Record<string, unknown> };
// The plan (M138, T31): the Squibby account's plan, from the shell only (app/src-tauri/src/runner.rs plan_state_line), when
// the engine says hello and whenever the plan changes; a page cannot (it is not in the shell's ALLOWED). Max covers what
// Pro covers, and also takes the strongest review on every change. "trial" is still read (an older shell) but no shell
// sends it any more (founder, 19 Nov 2026: no trial). With paymentsOn false nothing is gated, whatever plan says.
export const PLANS = ["free", "trial", "pro", "max"] as const;
export type PlanName = (typeof PLANS)[number];
export type PlanState = Envelope & { type: "plan.state"; plan: PlanName; trialEndsAt?: string; paymentsOn: boolean };
// The free fix count (payments spec sections 2 and 9), from the engine (runner/src/plan.ts). Sent only while payments are
// on: when a plan.state arrives, and each time a proven fix is counted. used and limit: this calendar month's counted fixes
// and how many Free allows; resetsOn: the 1st of next month in this Mac's local time (YYYY-MM-DD), when they come back;
// everUsed: a free fix has been counted on this Mac before (since the last Delete everything), so Settings may offer the trial.
export type PlanUsage = Envelope & { type: "plan.usage"; used: number; limit: number; resetsOn: string; everUsed: boolean };
// A command the plan does not cover was not started (payments spec section 3): the limit card, or the card behind a Pro tag.
// reason: fixes (this month's free fixes are used, resetsOn says when they come back), or the Pro only feature tapped. command:
// the command that was not started, so the page that sent it stops waiting. agent and project: the command's own, if it had
// them. Never sent while payments are off. It is not an error: nothing failed and nothing changed.
export const PLAN_LIMITS = ["fixes", "ship", "recaps", "looks"] as const;
export type PlanLimitReason = (typeof PLAN_LIMITS)[number];
export type PlanLimit = Envelope & { type: "plan.limit"; reason: PlanLimitReason; resetsOn?: string; command?: string };
// Make something with no project open (F23, M14 Part 1): "make me a website for my bakery", "research who competes with X".
// A page sends it to the shell only (start_in_new_folder), never to the engine, and it names no project. The shell makes a
// new empty folder named after the request in plain words (app/src-tauri/src/newfolder.rs; where it goes is the setting
// make.folder), chooses it as the project, and sends an ordinary drive.plan (build: a plan first) or research.ask for it
// with these words, model and budget, which the engine runs like any other task. The engine cannot read this command
// (parseCommand refuses it), so it can never be asked to make a folder outside a project. parseShellCommand and the shell's
// own check both run protocol/fixtures/project-new-cases.jsonl, with the task each one becomes.
export const NEW_FOLDER_KINDS = ["build", "research"] as const;
export type NewFolderKind = (typeof NEW_FOLDER_KINDS)[number];
/** The longest request, in characters a person sees: the ask box's longest draft (app/src/askbox.ts MAX_DRAFT). */
export const MAX_REQUEST_CHARS = 4000;
export type ProjectNew = { v: 1; id: string; ts?: string; type: "project.new"; kind: NewFolderKind; request: string; agent: string; model: string; budgetUsd: number; offTheRecord?: boolean };
export type ShellCommand = ProjectNew;
// M52, the review of every change (F30, runner/src/review/): the engine watches the open project folder (only that one, and
// only while review.mode is not off and Flow is on) and, once nothing has changed for review.quietSeconds, says a batch is
// ready (review.batch). A batch is everything that changed since the last review or the engine's own last task, measured
// against its own shadow snapshots (T06); it never runs a git command that writes and never reads the person's git history.
// review.now: review the batch named (or, with none, whatever changed since the last review, even before the quiet time
// ends). proof: also run the project's own build and tests (the proof ladder, T07); with review.mode automatic every
// batch is reviewed with proof by itself. review.dismiss: "Looks fine", the card closes and the next batch starts after it.
// review.fix: Fix it, an ordinary task in drive mode built from the review (secrets never in it), with its safety copy and
// Undo; it is gated like any fix. All three name the project, so the shell holds them to the folder the person chose.
export const REVIEW_RATINGS = ["safe", "worth_a_look", "stop"] as const;
export type ReviewRating = (typeof REVIEW_RATINGS)[number];
export const REVIEW_TOUCHES = ["sign_in", "payments", "data", "settings", "secrets", "dependencies", "look_only"] as const;
export type ReviewTouch = (typeof REVIEW_TOUCHES)[number];
// M57: open_table (a table anyone can read, from a changed migration), signed_in_open (every signed in account can read
// all its rows), key_in_page (a key that would reach the page every visitor loads), house_rule (a "never edit" rule of the
// project's own .companion/rules.txt matched a changed file) and house_rule_ask (an "ask before editing" rule matched).
// M74: chosen_stop, a change to a kind the person asked to always stop for (review.stopKinds: sign in, payments).
// M77: weakened_check (a test skipped or narrowed, an assertion deleted, a coverage threshold lowered, a CI or lint check
// told to pass anyway; runner/src/review/weakened.ts) comes before every other reason; claimed_passed (the words say the
// checks pass, the checks did not run or failed).
// M79 (T18): package_critical and package_high, a package the change added or moved to a new version has a known serious
// problem on OSV.dev (runner/src/review/osv.ts): critical is Fix this first, high is worth a look.
// M117 (runner/src/money/review.ts): paid_route_open (the change added a route that calls a paid AI or sends email or SMS,
// with no limit), form_open (a public form or sign in route with no bot check and no limit) and tracker_no_consent (a
// tracker with no cookie consent). All three are worth a look at most, never Fix this first.
// M118 (runner/src/blastradius.ts): callers_may_break, another file imports a function the change removed or now calls it
// with too few arguments. Read by names, not types, so worth a look at most, never Fix this first (review.blastRadius).
export const REVIEW_REASONS = ["weakened_check", "claimed_passed", "secret_in_code", "removed_still_used", "checks_failed", "risky_with_failing_checks", "secret_file_changed", "touches_risky", "files_removed", "too_many", "model_concern", "open_table", "signed_in_open", "key_in_page", "house_rule", "house_rule_ask", "chosen_stop", "open_private_page", "package_critical", "package_high", "paid_route_open", "form_open", "tracker_no_consent", "callers_may_break"] as const;
export type ReviewReasonKind = (typeof REVIEW_REASONS)[number];
/** M74: the review mode in force for a project: its own choice (review.modeHere), or with Same as everywhere (or nothing
 *  valid) the app's review.mode. The engine, the shell (main.rs review_watched) and the pages all decide by this rule. */
export const REVIEW_MODES = ["ask", "automatic", "off"] as const;
export type ReviewMode = (typeof REVIEW_MODES)[number];
export function reviewModeOf(app: unknown, here: unknown): ReviewMode {
  if ((REVIEW_MODES as readonly unknown[]).includes(here)) return here as ReviewMode;
  return (REVIEW_MODES as readonly unknown[]).includes(app) ? (app as ReviewMode) : "ask";
}
/** M57 feature 7: how strict a review is (review.strictness). Quiet shows only Fix this first; Normal is the usual and leaves
 *  out the kinds the person said not to flag here; Careful shows every worth a look, those kinds too. */
export const REVIEW_STRICTNESS = ["quiet", "normal", "careful"] as const;
export type ReviewStrictness = (typeof REVIEW_STRICTNESS)[number];
/** The reasons "Don't flag this kind here again" may be offered on, and the line it saves in What I remember (the project's
 *  memory, with its source). The engine reads the same lines back, so the two can never disagree; a line the person edits
 *  or forgets no longer silences anything. Never a key, a settings or key file, open data or any Fix this first: those are
 *  not in this list, and the engine refuses them whatever the memory says. */
export const REVIEW_SILENCE_LINES: Partial<Record<ReviewReasonKind, string>> = {
  touches_risky: "In reviews of this project, do not flag changes to risky areas.",
  files_removed: "In reviews of this project, do not flag removed files.",
  too_many: "In reviews of this project, do not flag large batches of changes.",
  model_concern: "In reviews of this project, do not flag concerns from the written summary.",
  // M117
  paid_route_open: "In reviews of this project, do not flag routes with no rate limit.",
  form_open: "In reviews of this project, do not flag forms with no bot check.",
  tracker_no_consent: "In reviews of this project, do not flag trackers with no consent.",
  // M118
  callers_may_break: "In reviews of this project, do not flag other files that may call a changed function the old way.",
};
/** The kinds a project's memory lines silence (the lines of REVIEW_SILENCE_LINES, any capital letters, nothing else). */
export function reviewSilenced(lines: readonly string[]): Set<ReviewReasonKind> {
  const want = new Set(lines.map((l) => l.trim().toLowerCase()));
  const out = new Set<ReviewReasonKind>();
  for (const [k, line] of Object.entries(REVIEW_SILENCE_LINES)) if (line && want.has(line.toLowerCase())) out.add(k as ReviewReasonKind);
  return out;
}
export const REVIEW_CHECKS = ["passed", "failed", "unknown", "not_run"] as const;
export type ReviewChecks = (typeof REVIEW_CHECKS)[number];
export const REVIEW_LANES = ["cheap", "strong", "none"] as const;
export type ReviewFile = { file: string; kind: "added" | "modified" | "deleted" };
/** M69: the pointed line with the lines either side of it, masked by the engine (runner/src/review/excerpt.ts): a key keeps
 *  only its known prefix and "…", never any of its secret part. At most three lines. */
export type CodeLine = { n: number; text: string };
/** M102: why the engine is sure of a reason, in data the pages put into one line (strings.ts). rule: a fixed rule of the
 *  engine matched at file (and line). line: a model's worry whose file and line code found inside a changed place of this
 *  batch. check: the project's own checks (the failing one's label and exit code, or outcome for a claimed pass). osv: a
 *  known problem's OSV.dev id. house_rule: the project's own rule (its text, secrets hidden). setting: the person's own
 *  setting (a chosen stop, or the batch size limit with count and max). run: a page the check opened without a sign in.
 *  Never a line of the person's code or a value. */
export const REVIEW_PROOF_BY = ["rule", "line", "check", "osv", "house_rule", "setting", "run"] as const;
export type ReviewProofBy = (typeof REVIEW_PROOF_BY)[number];
export type ReviewProof = { by: ReviewProofBy; file?: string; line?: number; check?: string; exit?: number; outcome?: "failed" | "not_run"; id?: string; rule?: string; count?: number; max?: number };
export type ReviewReason = { kind: ReviewReasonKind; say: string; file?: string; line?: number; lines?: CodeLine[]; proof?: ReviewProof };
export type ReviewNow = Envelope & { type: "review.now"; project: string; batch?: string; proof?: boolean;
  /** M123 (F33): what the person typed or pasted on the done card as their ask to the other tool. Optional; the engine cleans
   *  it (promises.ts cleanAsk) and keeps it only with this review. The done hook itself never reads the tool's input. */
  asked?: string };
/** M57 feature 1: how the card was closed, for its row in History. looksFine: Looks fine. sentBack: Copy for my AI was
 *  pressed on this card before it was closed. Absent: closed with no review (Skip this one). */
// M74: quiet, closed by itself after a review that found nothing (review.whenNothing).
export const REVIEW_CLOSED_HOW = ["looksFine", "sentBack", "quiet"] as const;
export type ReviewDismiss = Envelope & { type: "review.dismiss"; project: string; batch: string; how?: (typeof REVIEW_CLOSED_HOW)[number] };
export type ReviewFix = Envelope & { type: "review.fix"; project: string; batch: string; agent: string; model: string; budgetUsd: number };
// M101: Put these files back, on a review that ran (the card, or its row in History). review.undoPlan only looks (one shadow
// snapshot of the folder as it is now) and says what would come back; review.undo is the person's yes, and puts back only
// that batch's files from its own version before. overwrite: files changed again after the batch that the person said to
// put back too (their version is kept in the recovery folder first). Never the whole project, never a .env file, never git.
export type ReviewUndoPlan = Envelope & { type: "review.undoPlan"; project: string; batch: string };
export type ReviewUndo = Envelope & { type: "review.undo"; project: string; batch: string; confirm: true; overwrite?: string[] };
/** M123 slice 5: a receipt page shared as a link on the person's tap (runner/src/receiptlinks.ts): share it, delete one, or
 *  list the ones still alive. The page is the app's own share page (M88); the Squibby sign in carries it, never a Claude key. */
export type ReceiptShare = Envelope & { type: "receipt.share"; html: string; title?: string };
export type ReceiptUnshare = Envelope & { type: "receipt.unshare"; link: string };
export type ReceiptShares = Envelope & { type: "receipt.shares" };
export type SharedLink = { id: string; url: string; expiresAt: string; title?: string };
/** The links alive now, and what the last share or delete did. reason: signIn (no Squibby sign in), offline, refused (with
 *  the server's words), bad_answer, unknown (no such link here). */
export type ReceiptShared = Envelope & { type: "receipt.shared"; links: SharedLink[];
  last?: { ok: boolean; url?: string; expiresAt?: string; removed?: string; reason?: "signIn" | "offline" | "refused" | "bad_answer" | "unknown"; say?: string } };
/** M124: Squibby for teams (runner/src/team.ts). Everything goes to Squibby's own server with the Squibby sign in, only on
 *  the person's press; sharing receipts is off until they turn it on. */
export type TeamShow = Envelope & { type: "team.show"; receipts?: boolean };
export type TeamMake = Envelope & { type: "team.make"; name: string; me: string };
export type TeamJoin = Envelope & { type: "team.join"; invite: string; me: string };
export type TeamLeave = Envelope & { type: "team.leave" };
export type TeamShareSet = Envelope & { type: "team.share"; on: boolean };
export type TeamRulesSet = Envelope & { type: "team.rules"; rules: { kind: string; pattern: string }[] };
export type TeamInvite = Envelope & { type: "team.invite" };
export type TeamRemove = Envelope & { type: "team.remove"; name: string };
export type TeamInfo = { id: string; name: string; me: string; share: boolean; role?: "admin" | "member"; members?: { name: string; role: "admin" | "member" }[]; rules?: { kind: string; pattern: string }[] };
export type TeamReceiptRow = { seq: number; by: string; at: number; project: string; tool: string; verdict: "works" | "needs_you" | "not_done" | "put_back"; lines: string[]; checks: { label: string; result: "passed" | "failed" | "skipped" }[]; flags: string[]; asked?: { kept: number; missing: number } };
/** The team as this Mac knows it (null: not in a team), the latest shared receipts when asked for, a new invite code right
 *  after one was made, and what the last press did (reason: signIn, offline, refused with the server's words, none). */
export type TeamStateEvent = Envelope & { type: "team.state"; team: TeamInfo | null; receipts?: TeamReceiptRow[]; invite?: string;
  last?: { ok: boolean; did?: string; reason?: string; say?: string } };
export type Command = TeamShow | TeamMake | TeamJoin | TeamLeave | TeamShareSet | TeamRulesSet | TeamInvite | TeamRemove | ReceiptShare | ReceiptUnshare | ReceiptShares | ReviewNow | ReviewDismiss | ReviewFix | ReviewUndoPlan | ReviewUndo | PlanState | WatchAdd | WatchList | WatchRemove | WatchPause | WatchCheck | WatchFix | WhereWasI | SettingsApply | EngineWarm | BisectStart | BisectUndo | ErrorExplain | SecondLookCheck | TeachTry | TeachCheck | SpendingShow | SpendingSet | BrowserCheck | BrowserInstall | MetricsSet | MetricsNote | MetricsShow | MetricsErase | WalkList | WalkStart | WalkActed | WalkAnswer | WalkSkip | WalkStop | DiagramAsk | ProjectInspect | ProjectInstall | ProjectClone | ProblemFind | DoctorCheck | AuthCheck | MemoryAdd | AssistImage | ShipPreview | ShipLive | ShipRollback | RecapAsk | ExplainSet | MemoryAgents | MemoryList | MemoryForget | MemoryEdit | MemoryPause | MemoryErase | MemoryExport | MemoryRestore | RunnerPing | GoogleAccounts | ShipCheck | ResearchAsk | RescueDiagnose | DrivePause | DriveResume | LoopChoose | DrivePlan | DriveApprove | TasksList | AssistPrompt | AssistLocate | AssistCancel | AgentStart | AgentSend | AgentInterrupt | AgentInterruptAll | ApprovalResolve | CheckpointRestore | CheckpointPutBack | CheckpointMark | ShipSignIn | PracticeKey | DoneSignalShow | DoneSignalAdd | DoneSignalRemove | DoneSignalAnyLine | ToolJump | ToolAskAnswer | CostChoose | ProofSignIn | WeekShow | ShipWhyLive | JobsSave | JobsList | JobsDrop | TutorList | TutorNote | TutorForget;

export type AgentStateName = "idle" | "listening" | "thinking" | "working" | "checking" | "needsYou" | "done" | "error";

export type RunnerHello = Envelope & { type: "runner.hello"; runnerVersion: string; sdk: string; claudeCode?: string };
/** `tested`: only right after the person saved a key, what Anthropic said about it (runner/src/keytest.ts). */
export type AuthStatus = Envelope & { type: "auth.status"; method: "api_key" | "plan" | "cloud" | "managed" | "none" | "unknown"; source?: string; tested?: "works" | "refused" | "no_connection" | "unknown" };
export type CheckpointCreated = Envelope & {
  type: "checkpoint.created"; project: string; agent: string; checkpoint: string; label: string; files: number;
  skipped: { path: string; reason: string }[];
  practice?: string;   // the practice id the task was started with, echoed back
};
export type AgentState = Envelope & { type: "agent.state"; agent: string; state: AgentStateName };
export type AgentTool = Envelope & { type: "agent.tool"; agent: string; tool: string; summary: string; toolUseId: string; undoable: boolean; outcome?: "ran" | "blocked" | "needs_approval" | "denied" };
/** M55, live progress: a file the agent's own tool really changed, the moment that tool finished (runner/src/livefile.ts).
 *  `file` is from the project folder down, with "/" between folders. Only a change seen on disk is told (rule 14); the
 *  receipt stays the whole list, with what commands changed too. */
export type AgentFile = Envelope & { type: "agent.file"; agent: string; file: string; kind: "added" | "modified" | "deleted" };
export type ApprovalRequest = Envelope & {
  type: "approval.request"; approval: string; agent: string; checkpoint: string; toolUseId: string;
  risk: "irreversible" | "git" | "outside_project" | "install" | "network" | "settings" | "house_rule" | "scripts"; title: string; expiresAt: string;
  /** M28: what will happen, in plain words: the command (secrets covered) or the file. Shown on the card so nobody answers
   *  a question they cannot read. Absent from older engines. */
  action?: string;
  /** M28: whether Undo can take it back. Absent from older engines (the card then says nothing either way). */
  undoable?: boolean;
  /** M67: true when a check asks it (install the packages, go online, run the scripts), not a tool Claude wants to use.
   *  The first run screen shows these, since it covers Home while the first check runs. */
  check?: boolean;
  /** M85: Always allow for this project fits this question: the house rule line the card saves on that answer (rules.house).
   *  Only for a plain read outside the project, never for anything destructive, live or that Undo cannot take back, and
   *  only while approval.offerAlways is on. */
  always?: string;
  /** M85: the command touches a live system a saved copy cannot bring back (livesystems.ts): Allow once is the only yes. */
  live?: boolean;
};
export type CostUpdate = Envelope & {
  type: "cost.update"; agent: string; usdEstimate: number; basis: string; tokens: { in: number; cacheRead: number; out: number };
};
// A line in the project as it is now (1-based), with its text (secrets hidden), so the person's editor can show it and the
// ring can find it on screen.
export type ChangeAt = { file: string; line: number; lineText: string };
export type Receipt = Envelope & {
  type: "receipt"; agent: string; checkpoint: string;
  // M66: added and removed lines per file as git counts them (absent for a file that is not text); was: its length before,
  // only for a file that lost many lines.
  changed: { file: string; kind: "added" | "modified" | "deleted"; added?: number; removed?: number; was?: number }[];
  askWords?: number;   // M66: how many words the ask had, for the warning on a big rewrite for a small ask
  commands: number; notUndoable: string[]; proof: "passed" | "partial" | "failed" | "skipped"; usdEstimate: number;
  /** M130: the task fixed a problem (Fix it, Point at the problem, a practice, a rescue) or made something new. */
  fix?: boolean;
  picture?: boolean;   // a before and after picture is being made and will follow as receipt.visual
  inPlan?: boolean;    // one step of an approved plan (Drive); the plan as a whole ends with drive.done
  changedAt?: ChangeAt;   // the first changed line, for "Show me what changed"
  repeat?: { first: ChangeAt; second: ChangeAt; was: string; now: string };   // the same small change made in two places (was -> now)
  practice?: string;   // the practice id the task was started with, echoed back
  ended?: "done" | "needs_you" | "stopped" | "failed";   // how the task ended: only done and needs_you count as a real use (groups, F20)
  /** M45: why a "failed" task stopped, so the result can name a limit instead of "Something went wrong". Only with ended
   *  "failed"; absent from older engines. `ended` keeps its four words (groups, F20). */
  endedWhy?: "check_failed" | "spending_limit" | "daily_limit" | "turns" | "no_connection" | "claude_busy" | "error";
  mode?: "drive" | "rescue" | "research" | "ship";   // the mode the task ran in
  /** M77: the task's last words claimed the checks pass, but the proof says they did not run or failed. */
  claimedPassed?: boolean;
  /** M77b: the shared notes for other AI tools that changed while the task ran (memory, not the fix): Undo leaves them. */
  notesStay?: ("AGENTS.md" | "CLAUDE.md")[];
  said?: string;   // the agent's last words, the message it ended on: secrets hidden, clipped (runner/src/asks.ts)
  /** M85 (research feature 4): not_asked, the task changed files the request did not name or said to leave alone;
   *  said_other, a command it ran goes against what it said it would do (review/drift.ts). Plain words, at most two. */
  flags?: { kind: "not_asked" | "said_other"; say: string }[];
  /** M123: did it do what you asked. Each promise of the ask (review/promises.ts) in plain words, and what the hidden browser
   *  found: kept, not_kept or could_not_check (with why). At most five. The stamp says works only when the checks passed and
   *  none is not_kept; could_not_check never counts as kept. */
  promises?: { say: string; result: "kept" | "not_kept" | "could_not_check"; why?: string; /** slice 4: the app being built, as the hidden browser saw it while trying this (base64 JPEG); never the screen. */ image?: string }[];
  asks?: boolean;  // those words stop to ask the person something: the follow up box is where they answer
  /** M104: a Fix it from a review: each problem that review found, checked again by its rules (never a model) against
   *  what the fix left. gone: checked again, it is not there. still: it is still there (the result is then not proven).
   *  unsure: the fix changed its files, but no rule can check this kind, so the person looks. batch: the review's. */
  rechecked?: { batch: string; findings: { say: string; outcome: FixOutcome }[] };
};
/** M104: what the rules found, problem by problem, after a Fix it. */
export const FIX_OUTCOMES = ["gone", "still", "unsure"] as const;
export type FixOutcome = (typeof FIX_OUTCOMES)[number];
/** M104: the most problems a receipt names, and the most characters each. */
export const RECHECKED_MAX = 20;
export const RECHECKED_SAY_MAX = 400;
/** M104: a receipt's rechecked part, of its known shape only. */
export function recheckedOk(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  if (typeof o.batch !== "string" || !/^rv_[0-9a-f]{10}$/.test(o.batch) || !Array.isArray(o.findings) || o.findings.length === 0 || o.findings.length > RECHECKED_MAX) return false;
  return o.findings.every((f: unknown) => { const x = f as Record<string, unknown>; return !!x && typeof x === "object" && typeof x.say === "string" && x.say.length > 0 && Array.from(x.say).length <= RECHECKED_SAY_MAX && (FIX_OUTCOMES as readonly unknown[]).includes(x.outcome) && Object.keys(x).every((k) => k === "say" || k === "outcome"); });
}
// Explain: two short lines of why and one check question. step: which Drive step it explains.
export type ExplainReady = Envelope & { type: "explain.ready"; agent: string; checkpoint: string; bullets: string[]; question?: { text: string; options: string[]; correct: number }; step?: { index: number; title: string }; usdEstimate: number };
// Your turn. made: false says why nothing was changed. target: the second place, now as it was before the fix. example: the
// first place, as it was and as it is. change: the words that changed. restore: the checkpoint that puts the whole fix back.
export type TeachReady = Envelope & { type: "teach.ready"; project: string; checkpoint: string; made: boolean; reason?: string; target?: ChangeAt; example?: { file: string; line: number; was: string; now: string }; change?: { was: string; now: string }; restore?: string };
// same: the person's change matches the fix Companion made there. The verdict is the proof ladder's, on their change.
// "cancelled" with a reason: nothing was checked (their place is still untouched, nothing is waiting, or something was busy).
export type TeachResult = Envelope & { type: "teach.result"; project: string; checkpoint: string; verdict: "passed" | "passed_with_gaps" | "failed" | "nothing_to_check" | "cancelled"; same: boolean; label?: string; detail?: string; problem?: Problem; reason?: string };
// One rung of the check of the person's own change, as it runs. Its own event, so it is never taken for the finished task's proof.
export type TeachStep = Envelope & { type: "teach.step"; project: string; checkpoint: string } & ProofStep;
// reason: one plain sentence for the person. detail: the raw failure, for the log only (the shell takes it off before the
// pages see the event). failed: the command type that failed, for the page's own logic, never shown.
export type ProtocolError = Envelope & { type: "protocol.error"; reason: string; line?: string; detail?: string; failed?: string };

export type AssistPromptDelta = Envelope & { type: "assist.prompt.delta"; req: string; text: string };
export type AssistPromptDone = Envelope & { type: "assist.prompt.done"; req: string; text: string; question?: string; options?: string[]; diff: [string, string][]; usdEstimate: number; handback: "paste" | "copy" };
// One target, or (targets) up to five in the order to look at them, the first being the same as the top level fields.
// mark: how it is drawn when confirmed (a guess only ever gets the soft ring). screen: 1 is the screen the pointer is on.
export type PointMark = "ring" | "arrow" | "underline" | "box";
export type PointTarget = { x: number; y: number; ocrId?: string; targetText: string; confidence: number; caption: string; mark?: PointMark; screen?: number };
/** lastStepWorked: when the question said the step before was clicked but not checked yet, whether the screen shows it
 *  worked (a judgment from the picture, never proof). */
export type AssistPoint = Envelope & { type: "assist.point"; req: string; step: number; x: number; y: number; ocrId?: string; targetText: string; confidence: number; caption: string; mark?: PointMark; screen?: number; targets?: PointTarget[]; lastStepWorked?: "yes" | "no" | "unsure" };
export type AssistError = Envelope & { type: "assist.error"; req: string; reason: string };
// An everyday look's answer, before its steps (which come as an ordinary assist.point with the same req, when steps > 0).
// found: a problem is on screen (for a recheck: still there). problem: at most two plain sentences. code: a spreadsheet
// error's code when the words on screen show one, and fromTable when its words come from the runner's own table. gone: the
// recheck's verdict: "yes" only when the code the first look read is no longer read on the screen and the look agrees,
// "looks" when only the look says so (a guess from a picture: the person is asked), "unsure" when it cannot be told (with
// code when that error is still read), "no" when it is still there. fixes: the table's usual fixes for that error.
export type AssistProblem = Envelope & { type: "assist.problem"; req: string; mode: LocateMode; found: boolean; problem?: string; kind?: string; code?: string; why?: string[]; question?: { text: string; options: string[]; correct: number }; fixes?: string[]; gone?: "yes" | "looks" | "no" | "unsure"; steps: number; fromTable?: boolean; usdEstimate: number };

// Where a check failed: a line in the project, a button in the app, or at least the error sentence.
export type Problem =
  | { kind: "line"; file: string; line: number; column?: number; lineText: string; message: string; from: string }
  | { kind: "button"; label: string; message: string; from: "browser" }
  | { kind: "message"; message: string; from: string };
// needs: "browser" means this step was skipped only because the hidden browser is not installed, so the page can offer it.
// summary: a failed step's one plain sentence; the detail (the check's own output) is shown behind Details.
// runs (M69): the commands the rung ran and their exit codes, for the receipt's proof ticks; absent from older engines.
export type ProofStep = { rung: string; label: string; status: "running" | "passed" | "failed" | "skipped"; detail: string; ms?: number; problem?: Problem; needs?: "browser" | "signIn"; summary?: string; runs?: { command: string; exit: number }[] };
// note: one plain line about a check that could not run (the Vercel tool missing or signed out), with what to do.
// A problem with from "deploy" is the line the last Vercel deploy failed at, confirmed in this folder.
export type ProblemFound = Envelope & { type: "problem.found"; project: string; agent: string; verdict: "passed" | "passed_with_gaps" | "failed" | "nothing_to_check" | "cancelled"; label?: string; detail?: string; problem?: Problem; needs?: "browser"; note?: string };
export type ProofStepEvent = Envelope & { type: "proof.step"; agent: string } & ProofStep;
export type ProofResult = Envelope & { type: "proof.result"; agent: string; verdict: "passed" | "passed_with_gaps" | "failed" | "nothing_to_check" | "cancelled"; steps: ProofStep[]; tries: number; of?: number;
  /** M75: private looking pages that opened without a sign in (paths only), a Worth a look finding, never a failure. */
  privateOpen?: string[];
  /** M128: the pages the change reaches through imports that the check opened after the home page (route paths only):
   *  opened fine, broken (the check failed there), or behind a sign in (not opened). */
  reached?: ReachedPageCheck[] };
export type ReachedPageCheck = { route: string; status: "opened" | "broken" | "needs_sign_in" };

/** M85 review: always, only for an Always allow for this project answer: "saved" when the engine added its house rule line
 *  to the rules file as it was on disk then, "notSaved" when it could not (the answer was then Allow once). */
export type ApprovalResolved = Envelope & { type: "approval.resolved"; approval: string; agent: string; outcome: "allowed" | "denied" | "expired" | "cancelled"; always?: "saved" | "notSaved" };

export type PlanReady = Envelope & { type: "plan.ready"; agent: string; steps: { id: number; title: string }[]; truncated: boolean; estimateUsd: number };
export type DriveStep = Envelope & { type: "drive.step"; agent: string; index: number; total: number; title: string; status: "started" | "done" | "not_done" | "stopped" | "over_budget" };
export type DriveDone = Envelope & { type: "drive.done"; agent: string; status: string; completed: number; total: number; usdEstimate: number };
/** ping (must fix 12): the id of the runner.ping it answers, so the Stop key's check waits for the answer to its own ping. */
export type RunnerPong = Envelope & { type: "runner.pong"; ping?: string };
export type ShipGates = Envelope & { type: "ship.gates"; project: string; canShip: boolean; gates: { id: string; label: string; status: "passed" | "blocked" | "could_not_check" | "not_applicable"; detail: string; findings?: string[]; overridable?: boolean; places?: { table: string; file: string; line: number; lineText: string }[] }[]; blockedBy: string[]; needsYou: string[]; confirmed: string[]; allowedCount: number;
  /** M117: money and fines (protocol/money.ts). Never a gate; absent from an older engine. */
  money?: MoneyPart };
// file: where the notes were filed in the project; none off the record, where nothing is kept.
export type ResearchDone = Envelope & { type: "research.done"; agent: string; title: string; answer: string; notes: { text: string; source: string }[]; file?: string };
export type RescueReport = Envelope & { type: "rescue.report"; agent: string; summary: string; works: string[]; broken: string; steps: { id: number; title: string }[]; evidence: { label: string; status: string; detail: string }[]; estimateUsd: number };
export type DrivePaused = Envelope & { type: "drive.paused"; agent: string; reason: "files_changed" | "editor" | "terminal" | "you"; path?: string };
// index: the Drive step (from 1); 0 for a single task, whose title is the task's label.
// tries and same: how the tries ran out, sent only when it was not the usual three identical failures (the settings
// work.tries and work.askOnAnyFailure): how many checks failed in a row, and whether all of them the same way.
export type LoopStuck = Envelope & { type: "loop.stuck"; agent: string; index: number; title: string; failure: { label: string; detail: string }; options: { id: string; label: string }[]; tries?: number; same?: boolean; rung?: "retry" | "research" | "lastWorking" };
// undone (M45): an Undo put the project back to before this task. back: "Bring the fix back" then put its files back again
// (undone stays set: nothing was checked since).
/** failedCheck (M72): the rung of the check that failed (install, checks, tests, start, browser, review), for a failed task. */
export type TaskSummary = { id: number; label: string; status: string; usd: number; startedAt: string; endedAt: string | null; checkpoint: string | null; changed: number | null; proof: string | null; undone?: boolean; back?: boolean; lastWorking?: boolean; star?: boolean; name?: string; failedCheck?: string;
  /** M104: a Fix it from a review left this many of its problems still there, so it is not proven (absent: none, or not a Fix it). */
  still?: number;
  /** M123: how many promises of the ask were kept, and how many were not there. Counts only. */
  asked?: { kept: number; missing: number };
  /** QA1: on a row an Undo took back (and not brought back since): the Undo's own safety copy, while it is still kept. A
   *  checkpoint.restore of it is Bring back. Absent when there is nothing to bring back. */
  undoSafety?: string };
/** M77: a saved copy taken the instant before the person's own AI tool ran a destructive command (runner/src/guard.ts), as
 *  its own row in History: never a task, so no verdict is read from it. command: the short, redacted command (60
 *  characters). undone: an Undo went back to this copy or an earlier one. */
export type SavedRowView = { id: number; at: string; checkpoint: string; command: string; undone: boolean };
/** M77: what the safety net caught in the last seven days, from real rows only (rule 16: a count, never praise). falseDones:
 *  reviews whose checks failed or whose words claimed a pass that did not run. keys: keys found in code. weakened: checks a
 *  change weakened. saved: saved copies an Undo went back to. undone: tasks put back with Undo. */
export type CaughtView = { since: string; falseDones: number; keys: number; weakened: number; saved: number; undone: number };
/** M79: the weekly summary for the open project, asked for on the person's press (a "This week" row in History), never
 *  pushed. Counted from real rows of the seven days from since to until (rule 16: counts, never praise or a streak).
 *  reviews and files: changes reviewed. caught: the M77 counts plus packages (reviews that found a package with a known
 *  serious problem). proven: fixes whose checks passed. undone: tasks put back with Undo. saved: copies saved before a
 *  destructive command; savedUsed: those an Undo went back to. decisions: the decisions and house rules Claude Code is
 *  told at the start (memory), at most 10, as written. againstRules: reviews that found a change against a house rule. */
export type WeekView = {
  since: string; until: string; reviews: number; files: number;
  caught: { keys: number; weakened: number; falseDones: number; packages: number };
  proven: number; undone: number; saved: number; savedUsed: number; decisions: string[]; againstRules: number;
  /** M88 (Your numbers): tasks Squibby ran for the person in the seven days, and the days with any row (at most 8, as the
   *  seven days can touch eight dates). Counts only. */
  jobs?: number; days?: number;
  /** M94 (What Squibby saved you): real events that stopped waste in the same seven days, each counted once (tasklog.ts
   *  spared). Counts only: no amount ever reaches a page (F29, M69). */
  spared?: SparedView;
};
/** M94: the task log's marks, one per real event (tasklog.ts mark). */
export const MARK_KINDS = ["loop_stopped", "cost_paused", "bisect_found", "drift"] as const;
export type MarkKind = (typeof MARK_KINDS)[number];
/** M94: loopsStopped, tasks the fix loop breaker stopped; paused, tasks the cost pause stopped to ask about, and
 *  pausedStopped, those the person then stopped or undid (never more than paused); foundNoModel, versions Which task broke
 *  it? named with no model; wrongCaught, wrong changes a review flagged that the person then fixed or undid; liveAsks, asks
 *  before a command that touches a live system. Saved copies before destructive commands are WeekView.saved already. */
export const SPARED_KEYS = ["loopsStopped", "paused", "pausedStopped", "foundNoModel", "wrongCaught", "liveAsks"] as const;
export type SparedView = Record<(typeof SPARED_KEYS)[number], number>;
export type WeekShow = Envelope & { type: "week.show"; project: string };
export type WeekSummary = Envelope & { type: "week.summary"; project: string; week: WeekView };
/** sinceCheck (must fix 11): whether the project's files changed since the version its last passed check ran on ("same" or
 *  "changed"). Absent when no passed check is known this session, or a task is writing to the project. */
/** M57 feature 1: a review that ran, as a row in History. Names of files only (at most 20), never their text; the summary
 *  had secrets hidden before it was kept. did: what the person did with it (open: nothing yet, or the engine closed before;
 *  no_longer_applies: a newer change made every reason go away). */
export const REVIEW_DID = ["open", "looks_fine", "sent_back", "fix", "no_longer_applies", "closed_quietly"] as const;
export type ReviewRowView = { id: number; at: string; count: number; files: string[]; rating: ReviewRating; touches: ReviewTouch[]; checks: ReviewChecks; did: (typeof REVIEW_DID)[number]; summary: string;
  /** M101: the batch, and whether Put these files back can be offered: ok (its versions are kept), gone (cleaned up), done
   *  (already put back). None for a row kept before M101. */
  batch?: string; undo?: (typeof REVIEW_UNDO_STATES)[number] };
export const REVIEW_UNDO_STATES = ["ok", "gone", "done"] as const;
export type TasksListEvent = Envelope & { type: "tasks.list"; project: string; tasks: TaskSummary[]; sinceCheck?: "same" | "changed"; reviews?: ReviewRowView[]; lastWorking?: { checkpoint: string; at: string }; saved?: SavedRowView[]; caught?: CaughtView; asked?: AskedRowView[] };
// made: false means no picture after all (stopped, or it could not be made); the card stops waiting for it.
// before (M69): the earlier version's picture, for the before and after pair; absent when it could not be pictured.
export type ReceiptVisual = Envelope & { type: "receipt.visual"; agent: string; project: string; checkpoint: string; made: boolean; image?: string; before?: string; caption: string; circles: number; file?: string };
export type ShipCard = Envelope & { type: "ship.card"; project: string; url: string; title: string; image: string; withShot: boolean };
/** M87: Why is live broken?, part by part as each finishes (running), then done, or stopped. liveUrl: the live address the
 *  pages were opened on. */
/** M89 (usage runway): how much of the person's Claude is left, from what the Agent SDK really reports on Squibby's own runs
 *  (runner/src/runway.ts). source plan: the plan's own numbers (rate_limit_event, the plan route only). source limit_hit:
 *  Claude turned a request away just now (429), the only thing the API key route reports. usedPct: the share of the window
 *  used, 0 to 100. resetsAt: when the window resets. retryInS: how long Claude Code waits before it tries again. M91 review:
 *  nextPct, nextResetsAt and nextWindow are the fullest window that resets after the one shown, so the pages still have a
 *  reading once the shown window resets; all three or none. Numbers and times only. */
export const RUNWAY_STATES = ["ok", "near", "out"] as const;
export const RUNWAY_WINDOWS = ["five_hour", "seven_day", "seven_day_opus", "seven_day_sonnet", "overage", "other"] as const;
export type UsageRunway = Envelope & { type: "usage.runway"; state: (typeof RUNWAY_STATES)[number]; source: "plan" | "limit_hit"; usedPct?: number; resetsAt?: string; window?: (typeof RUNWAY_WINDOWS)[number]; retryInS?: number;
  nextPct?: number; nextResetsAt?: string; nextWindow?: (typeof RUNWAY_WINDOWS)[number] };
export type SavedJobView = { id: string; kind: (typeof SAVED_JOB_KINDS)[number]; prompt: string; savedAt: string; resetsAt?: string };
export type JobsSaved = Envelope & { type: "jobs.saved"; project: string; jobs: SavedJobView[] };
/** M95: what the light tutor keeps, for Learn. on: the switch (tutor.on); paused: Pause memory, which stops new signals too. */
export type TutorLearned = Envelope & { type: "tutor.learned"; on: boolean; paused: boolean; signals: LearnedSignal[] };
export type ShipWhyLiveEvent = Envelope & { type: "ship.whyLive"; project: string; stage: "running" | "done" | "stopped"; parts: LivePart[]; liveUrl?: string; /** M87 review: why nothing ran (not_set_up: this Mac's engine has no tools for it) */ reason?: "not_set_up" };
/** M58 (UI 13): where the person's own Vercel sign in is. opened: Vercel's own page (url, always https on vercel.com) is
 *  ready to open in their browser. lesson: the step could not run here, so the step by step lesson is offered. */
/** M58 (feature 9): what the key practice's step did. wrote: the pretend AI's change is in the copy (written: false when it
 *  was already there). fixed: the key is in .env.local now; checkpoint is the safety copy Undo puts back, changed the files,
 *  clean whether the review's key rule now finds no key in the code. refused: nothing was written, with why. */
export type PracticeKeyEvent = Envelope & { type: "practice.key"; project: string; step: "wrote" | "fixed" | "refused"; written?: boolean; checkpoint?: string; changed?: { file: string; kind: "added" | "modified" }[]; clean?: boolean; reason?: string };
/** M75: each tool's done signal in a project. file: the hook file from the project down; adds: the exact text the card shows
 *  before the yes; creates: the file is not there yet. problem: why the last add or remove wrote nothing. */
/** M85: stale, Squibby's line is there but older than today's (turning it off and on again writes the new one, after the card). */
export type DoneSignalState = Envelope & { type: "donesignal.state"; project: string; tools: { tool: DoneSignalTool; hook?: HookKind; on: boolean; file: string; adds: string; creates: boolean; problem?: string; stale?: boolean }[]; problem?: string };
/** M77: a saved copy was taken the instant before the person's own AI tool ran a destructive command. command: short and
 *  redacted (60 characters), the same words as the History row. */
export type GuardSaved = Envelope & { type: "guard.saved"; project: string; checkpoint: string; command: string };
/** M85: the person's own AI tool was told to ask them first about a command that touches a live system (guard.ts). command:
 *  short and redacted (60 characters); reason: Squibby's plain reason, redacted, at most 300 characters. */
export type GuardAsked = Envelope & { type: "guard.asked"; project: string; command: string; reason: string; kind?: "login"; outcome?: LoginOutcome; tool?: DoneSignalTool };
/** M103: a command or file read in the person's own tool reached for saved logins (the Keychain, a login or key file): kind
 *  "login", with what happened. asked: the tool asked the person first. ran: not stopped. Squibby let it through (the tool
 *  cannot ask, or the person chose to be told only); the hook fires before the tool runs, so it is not known whether the
 *  read happened (the tool's own approval or the person may still stop it). blocked: the person chose Block and the tool
 *  was told not to run it. Never the file's contents. The M103 review: tool, the AI tool it came from (one of
 *  DONE_SIGNAL_TOOLS), when its hook names it; an older hook does not. */
export const LOGIN_OUTCOMES = ["asked", "ran", "blocked"] as const;
export type LoginOutcome = (typeof LOGIN_OUTCOMES)[number];
/** M85: an ask in History: the person's own tool asked (by "tool"), or Squibby's own card did (by "squibby", with what the
 *  person answered). */
export type AskedRowView = { id: number; at: string; command: string; reason: string; by: "tool" | "squibby"; answer?: "once" | "always" | "no" | "expired"; kind?: "login"; outcome?: LoginOutcome; tool?: DoneSignalTool };
/** M77: Claude Code is waiting for the person in this project (a permission or its idle prompt), or no longer is. message:
 *  Claude Code's own short notification (120 characters, redacted), never the question itself. */
/** M105: tool, the AI tool that waits when it is not Claude Code (Codex's PermissionRequest hook); absent means Claude Code.
 *  Codex's hook hands over no words, so its line never has a message. */
export type HookWaiting = Envelope & { type: "hook.waiting"; project: string; waiting: boolean; message?: string; tool?: DoneSignalTool };
/** M90: the person's own AI tool is working in a project (its guard hook saw it run a command), or is done (its done hook).
 *  Said at most once every few seconds per project; only the project, never the command. Flowflow peeks out watching. */
export type HookBusy = Envelope & { type: "hook.busy"; project: string; busy: boolean };
/** M113: the live feed in the notch (runner/src/livefeed.ts). At most 3 sessions, each with at most 4 lines: a file the tool
 *  edited (its path from the project down, or only its name outside it, with the lines added and taken away when known) or
 *  a command it ran (the short redacted form, as History keeps it). `n`: how many times in a row. `via`: told by the tool's
 *  hook, or seen in the folder (no counts). Never the edit's text, never the tool's own session id (`key` is a short hash). */
export type FeedEditLine = { kind: "edit"; path: string; added?: number; removed?: number; n: number };
export type FeedRunLine = { kind: "run"; command: string; n: number };
export type FeedSession = { key: string; project: string; tool?: DoneSignalTool; via: "hook" | "folder"; state: "working" | "done"; items: (FeedEditLine | FeedRunLine)[] };
export type FeedUpdate = Envelope & { type: "feed.update"; sessions: FeedSession[] };
/** M114: an ask of the person's own AI tool, for its card in the notch. Only the card's words travel: what the tool wants
 *  (action and a short redacted target: a command, a file from the project down, a site), the rule Always would write
 *  (Claude Code only), or the questions with their choices. Never the request itself, its session or its descriptions. */
export const TOOL_ASK_TOOLS = ["claude", "codex"] as const;
export const TOOL_ASK_KINDS = ["permission", "question", "plan"] as const;
export const TOOL_ASK_ACTIONS = ["run", "edit", "read", "fetch", "tool"] as const;
export const TOOL_ASK_OUTCOMES = ["allowed", "always", "denied", "answered", "inTool", "expired", "elsewhere", "done", "stopped"] as const;
export type ToolAskQuestion = { header?: string; question: string; multi: boolean; options: { label: string; about?: string }[] };
export type ToolAskRequest = Envelope & { type: "toolask.request"; ask: string; project: string; tool: (typeof TOOL_ASK_TOOLS)[number]; kind: (typeof TOOL_ASK_KINDS)[number]; action?: (typeof TOOL_ASK_ACTIONS)[number]; target?: string; always?: string; questions?: ToolAskQuestion[]; expiresAt: string };
export type ToolAskResolved = Envelope & { type: "toolask.resolved"; ask: string; outcome: (typeof TOOL_ASK_OUTCOMES)[number] };
/** M115: where a tool's session runs, said when it changes (runner/src/jump.ts): the app's own name and whether its exact tab
 *  can be found (Terminal and iTerm). Never the app's path, the terminal's name or a process id. */
export type ToolWhere = Envelope & { type: "tool.where"; project: string; tool: DoneSignalTool; app: string; tab: boolean };
/** M115: what Go to did: ok with the app's name, or why not (unknown: no session seen and no app of the tool's own; failed:
 *  the Mac did not open it). */
export const JUMP_WHY = ["unknown", "failed"] as const;
export type ToolJumped = Envelope & { type: "tool.jumped"; project: string; tool: DoneSignalTool; ok: boolean; app?: string; why?: (typeof JUMP_WHY)[number] };
/** M115: the open tag's line for this project. */
export type DoneSignalAnyLineEvent = Envelope & { type: "donesignal.anyLine"; project: string; line: string };
export const FEED_SESSIONS_MAX = 3;
export const FEED_LINES_MAX = 4;
/** M75: a task has used far more than a usual task here, and waits for the person. No amount (F29, M69). */
export type CostPause = Envelope & { type: "cost.pause"; agent: string; project: string };
export type CostResolved = Envelope & { type: "cost.resolved"; agent: string; choice: (typeof COST_CHOICES)[number] };
/** M75: where a sign in handover is. waiting: the card asks; needsBrowser: the visible browser is not on this Mac;
 *  downloading: it is being fetched (percent); opened: the window is open; checking: the check runs with the sign in;
 *  skipped, timedOut, failed: it ended with the gap kept (reason says why for failed). */
export const SIGN_IN_STAGES = ["waiting", "needsBrowser", "downloading", "opened", "checking", "skipped", "timedOut", "failed"] as const;
export type ProofSignInEvent = Envelope & { type: "proof.signIn"; agent: string; stage: (typeof SIGN_IN_STAGES)[number]; percent?: number; reason?: string };
export type ShipSignInEvent = Envelope & { type: "ship.signIn"; project: string; stage: "opened" | "done" | "failed"; url?: string; reason?: string; lesson?: boolean };
// scripts, checks, proofFile and launchFile: what the Settings rows for checking this project need (its own script names,
// the checks it has, and its own .claude/proof.json and .claude/launch.json, which win over Settings).
export type ProjectReportEvent = Envelope & { type: "project.report"; project: string; origin: "lovable" | "bolt" | "replit" | "unknown"; about: string; stack: string; needsInstall: boolean; installCommand: string | null; start: string | null; missing: string[]; missingCount: number; example: string | null; notes: string[];
  scripts?: string[]; checks?: ("typecheck" | "lint" | "build" | "test")[]; proofFile?: { expectText: string[]; click: string | null; expectAfterClick: string | null } | null; launchFile?: boolean };
export type ProjectInstallEvent = Envelope & { type: "project.install"; project: string; stage: "installing" | "done" | "failed" | "cancelled"; detail: string };
export type ProjectCloned = Envelope & { type: "project.cloned"; url: string; ok: boolean; path?: string; detail: string };
// The diagram is data: the page lays it out and the overlay draws it. made: false means none could be made.
export type DiagramReady = Envelope & { type: "diagram.ready"; project: string; ask?: string; made: boolean; reason?: string; diagram?: { nodes: { id: string; label: string }[]; edges: { from: string; to: string; label?: string }[]; broken: { node: string; reason: string } | { edge: [string, string]; reason: string }; caption: string }; usdEstimate?: number; /** M33: a drawn picture, checked (runner/src/sketch.ts). */ sketch?: { title: string; caption: string; shapes: Record<string, unknown>[] } };
// fromProject: made from this project's own setting names (runner/src/lessongen.ts), not a lesson file.
export type WalkLessons = Envelope & { type: "walk.lessons"; project: string; lessons: { id: string; title: string; app: string; goal: string; status: "draft" | "tried"; needsProject?: boolean; fromProject?: boolean; steps: number; saved: boolean }[]; problems?: number };
// already: after a pause, the person is first asked "Did you already do this?" and nothing is pointed at until they answer
// (Yes and No come back as walk.answer). Absent on every other step. passed: on the first step of a lesson that started
// where the person already is (teach.startWhereYouAre), how many steps were passed by as already done.
export type WalkStepEvent = Envelope & { type: "walk.step"; walk: string; project: string; lesson: string; title: string; index: number; total: number; variant: "main" | "instead"; say: string; find: string; ask: boolean; already?: boolean; log?: { say: string; how: "done" | "skipped" }[]; link?: string; passed?: number };
export type WalkAsk = Envelope & { type: "walk.ask"; walk: string; index: number };
export type WalkHelp = Envelope & { type: "walk.help"; walk: string; say: string };
// The step stays as it is: the project does not show its result yet (say: what is not there, in plain words). Not a failure.
export type WalkWait = Envelope & { type: "walk.wait"; walk: string; index: number; say: string };
export type WalkDone = Envelope & { type: "walk.done"; walk: string; project: string; lesson: string; title: string; steps: number };
export type WalkStopped = Envelope & { type: "walk.stopped"; walk: string; reason: string };
export type MetricsSummary = Envelope & { type: "metrics.summary"; enabled: boolean; days: Record<string, Record<string, number>>; totals: Record<string, number>; rates: Record<string, number | null> };
// Undo finished. recovered: big files replaced by their older small version, copied aside first. largeLeftAlone: big files not touched.
// yours: files the person changed themselves, which Undo left exactly as they are.
export type CheckpointRestored = Envelope & { type: "checkpoint.restored"; project: string; checkpoint: string; safety: string; recovered: string[]; largeLeftAlone: string[]; leftAlone: string[]; yours?: string[]; lastWorking?: true };
// Put those back too finished. ok false: nothing was changed (reason says why). savedTo: the folder holding the person's versions.
export type CheckpointPutBackDone = Envelope & { type: "checkpoint.putBackDone"; project: string; checkpoint: string; ok: boolean; putBack: string[]; skipped: string[]; savedTo?: string; safety?: string; reason?: string };
export type BrowserStatus = Envelope & { type: "browser.status"; installed: boolean; installing: boolean };
// The download's progress (percent 0 to 100 and its real size, once known), then done, failed or cancelled (Stop everything).
export type BrowserInstallEvent = Envelope & { type: "browser.install"; stage: "downloading" | "done" | "failed" | "cancelled"; detail: string; percent?: number; mb?: number };
// problem: why a new limit was refused or not kept; the limit shown is the one still in force.
/** M74: a project has used half, or most, of today's limit (spend.warnAt). Said once a day per project and level; it
 *  carries no amount (F29: a customer never sees cents). */
export const SPEND_WARN_LEVELS = [50, 80] as const;
export type SpendingWarn = Envelope & { type: "spending.warn"; project: string; percent: (typeof SPEND_WARN_LEVELS)[number] };
export type SpendingState = Envelope & { type: "spending.state"; project: string; limitUsd: number; spentUsd: number; minUsd: number; maxUsd: number; problem?: string };
// Which task broke it. Each check of a version is one run (at most maxRuns); "now" is the project as it is, "after" and
// "before" a version saved after or before the task named in label.
export type BisectProgress = Envelope & { type: "bisect.progress"; project: string; agent: string; run: number; maxRuns: number; what: "now" | "after" | "before"; label?: string };
export type BisectTask = { label: string; at: string };
// outcome: found (task names it; undo says whether it can be undone on its own or only shown), not_failing, already_failing
// (before the oldest task checked), after_last_task (changes made since the last task), outside_change (between two tasks),
// unsure (within earlier and later), too_few, cannot_check, busy, failed or cancelled.
export type BisectResult = Envelope & {
  type: "bisect.result"; project: string; agent: string;
  outcome: "found" | "not_failing" | "already_failing" | "after_last_task" | "outside_change" | "unsure" | "too_few" | "cannot_check" | "busy" | "failed" | "cancelled";
  runs: number; maxRuns: number; step?: { rung: string; label: string };
  task?: BisectTask & { checkpoint: string }; earlier?: BisectTask; later?: BisectTask;
  changed?: { file: string; kind: "added" | "modified" | "deleted" }[]; changedCount?: number; undo?: "safe" | "show_only"; why?: string; diff?: string; detail?: string;
};
// safety: the saved version from just before the undo (Undo can go back to it).
export type BisectUndone = Envelope & { type: "bisect.undone"; project: string; checkpoint: string; ok: boolean; reverted: string[]; safety?: string; reason?: string };
// The error explainer's answer: two plain sentences (none when it could not be explained, with reason), where it lives in the
// project when that could be confirmed, the first error line, and the selection with secrets hidden (the evidence for Fix it).
export type ErrorExplained = Envelope & { type: "error.explained"; req: string; project?: string; ok: boolean; sentences: string[]; where?: Problem; excerpt: string; evidence: string; reason?: string; usdEstimate: number };
// Second Look's answer (runner/src/secondlook.ts): a verdict when ok (solid, check, or I can't tell), the items to check (each
// with what looks wrong, how to check it, and a page a web search found when there is one), what it checked, what it could
// not tell, whether it searched the web (search, searches), and what it cost. Not ok: reason says why, in plain words.
export const LOOK_KINDS = ["number", "code", "fact", "citation", "logic", "other"] as const;
export const LOOK_SEARCH = ["searched", "not_needed", "off", "unavailable"] as const;
export type SecondLookItemView = { kind: (typeof LOOK_KINDS)[number]; claim: string; issue: string; verify: string; by: "recomputed" | "model"; source?: { url: string; title: string } };
export type SecondLookResult = Envelope & {
  type: "secondlook.result"; req: string; project?: string; ok: boolean; verdict?: "solid" | "check" | "cant_tell";
  items: SecondLookItemView[]; checked: string[]; cantTell: string[]; search: (typeof LOOK_SEARCH)[number]; searches: number; reason?: string; usdEstimate: number;
};
// What the engine took from settings.apply (names only) and what it refused (each then at its usual value), never values.
export type SettingsApplied = Envelope & { type: "settings.applied"; accepted: string[]; refused: string[] };
// The state of one watch. since: when it came to this state. history: the states it has been in, newest last (at most 20).
export type WatchView = { project: string; watch: string; kind: WatchKind; target?: string; schedule: string; state: WatchStateName; since: string; reason: string; lastCheckedAt?: string; nextAt?: string; checking: boolean; history: { at: string; state: WatchStateName }[] };
export type WatchStateEvent = Envelope & { type: "watch.state" } & WatchView;
export type WatchListEvent = Envelope & { type: "watch.list"; project: string; watches: WatchView[] };
// One alert when a watch goes from fine to failing, and one when it is fine again. Never repeated while it stays the same.
export type WatchAlert = Envelope & { type: "watch.alert"; project: string; watch: string; what: "failing" | "recovered"; kind: WatchKind; target?: string; reason: string; since: string };
// stopped: it was stopped or took too long, so text is only the watch's own reason; the page stops waiting and starts nothing.
export type WatchEvidence = Envelope & { type: "watch.evidence"; project: string; watch: string; kind: WatchKind; target?: string; text: string; stopped?: boolean };
// M57 feature 6: review, the project changed since and nobody looked yet, or a review said Fix this first and it still holds.
export type WhereNext = { action: "fixWatch"; watch: string } | { action: "findProblem" } | { action: "review" } | { action: "open" } | { action: "none" };
export type WhereReady = Envelope & { type: "where.ready"; project: string; lines: string[]; next: WhereNext };
// M52. A batch of changes is ready to review: up to 50 files (count is all of them; capped when more changed than one batch
// may look at one by one), the settings and key files among them by name only (secretFiles: nothing in them is read), and
// auto when review.mode is automatic, so its review follows by itself. A batch with count 0 means the changes it named are
// gone again (put back as they were): nothing is left to review, and the page closes its card.
/** Must fix 8 (M57): a batch of changes made while the engine was closed, or while it watched another project (or reviews
 *  were off). Only on the batch found when watching starts; a batch that grows after it has no mark. Never reviewed by itself. */
export const REVIEW_AWAY = ["closed", "notWatching"] as const;
/** M57 feature 5, the instant key warning (review.keyWarning): only the key rule ran, on this Mac with no model, on the
 *  lines the batch added. Where each key is (file and line, at most 10), never its text. Absent when the setting is off or
 *  nothing like a key was added. */
export type ReviewKeyPlace = { file: string; line: number; lines?: CodeLine[] };
/** M105: by, the AI tool whose done signal said this batch (it finished then); absent when no tool said so. It names who
 *  finished, never who wrote each file. */
/** M106: a Claude Code background job's name: its own folder under .claude/worktrees/ in the open project (letters, digits,
 *  dot, dash and underscore, up to 64, never starting with a dot). */
export const REVIEW_JOB_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
/** M106: a file this job changed that other open jobs changed too, each since its own starting point (their names). */
export type ReviewOverlap = { file: string; jobs: string[] };
/** M106: job, the background job whose folder these changes are in (paths are from that folder down); absent for the
 *  project's own folder. waiting: how many other background jobs' changes wait for a review behind this card (absent: none). */
export type ReviewBatchEvent = Envelope & { type: "review.batch"; project: string; batch: string; files: ReviewFile[]; count: number; capped: boolean; secretFiles: string[]; auto: boolean; away?: (typeof REVIEW_AWAY)[number]; keys?: ReviewKeyPlace[]; by?: DoneSignalTool; job?: string; waiting?: number };
export type ReviewStarted = Envelope & { type: "review.started"; project: string; batch: string; proof: boolean };
/** M57 feature 4: when a newer batch was reviewed, the rules looked again at an earlier review's reasons that were still
 *  open, with no model. fixed: the places (in that review's reasons) of those that no longer hold ("Changed since, this no
 *  longer applies"). closed: nothing is left, so its card closes and the newer review (by) shows. */
/** M86: the model's arrangement of a review's replay, after review.result (which never waits for it). The same checks. */
export type ReviewReplayEvent = Envelope & { type: "review.replay"; project: string; batch: string; replay: ReviewReplay };
export type ReviewRecheck = Envelope & { type: "review.recheck"; project: string; batch: string; by: string; fixed: number[]; closed: boolean };
/** M101: why Put these files back cannot be done now, as a code the page words (strings.ts). open: the batch is not closed
 *  (not reviewed yet); writing: the other tool is still changing files; busy: Squibby's own work is in the folder; gone: its
 *  version from before is no longer kept (cleaned up, or not known after a restart); done: already put back; nothing: no
 *  file of it can be put back; failed: it could not finish (nothing was changed). */
export const REVIEW_UNDO_WHY = ["open", "writing", "busy", "gone", "done", "nothing", "failed"] as const;
/** M101: what putting back a review's files would do. files: what would come back (at most 50 named, count all); later: its
 *  files changed again since (left alone unless named in overwrite); env: .env files it changed (never put back); cannot:
 *  files that cannot be written safely (behind a link, too big for a saved copy); committed: a commit was made in git since
 *  the change began (the page shows the command, never runs it). */
export type ReviewUndoPlanEvent = Envelope & { type: "review.undoPlan"; project: string; batch: string; ok: boolean; why?: (typeof REVIEW_UNDO_WHY)[number];
  files?: string[]; count?: number; later?: string[]; env?: string[]; cannot?: string[]; committed?: boolean };
/** M101: the put back. reverted: files back as they were; kept: changed again since and left as they are; saved: those put
 *  back over, the person's version kept in the recovery folder; safety: the copy taken just before (this is undoable too). */
export type ReviewUndone = Envelope & { type: "review.undone"; project: string; batch: string; ok: boolean; why?: (typeof REVIEW_UNDO_WHY)[number];
  reverted: string[]; kept?: string[]; saved?: string[]; env?: string[]; cannot?: string[]; committed?: boolean; safety?: string };
// The review. ok false: nothing was reviewed, reason says why in plain words (batch, when one was named). ok true: what changed
// (summary, notes: plain words, secrets hidden), what it touches, the rating and its reasons (the most serious first, each
// with its file and line when it has one), the files, what the project's own checks said (checks, and checksNote: one plain
// line), the ready "send back to my AI" message (sendBack, no secrets), which model wrote the words (none: the rules' own
// words, with no model, or at the day's limit, and note says why) and what it cost.
export type ReviewResultEvent = Envelope & {
  type: "review.result"; project: string; batch?: string; ok: boolean; reason?: string;
  /** M105: the AI tool whose done signal said this batch (review.batch's by). */
  by?: DoneSignalTool;
  /** M106: the background job this batch is from (review.batch's job), and the files other open jobs changed too. */
  job?: string; overlap?: ReviewOverlap[];
  /** Review findings: how many other background jobs' changes wait for a review now (0: none any more). */
  waiting?: number;
  rating?: ReviewRating; touches?: ReviewTouch[]; summary?: string; notes?: string[]; reasons?: ReviewReason[]; files?: ReviewFile[]; count?: number; capped?: boolean;
  secretFiles?: string[]; checks?: ReviewChecks; checksNote?: string; sendBack?: string; lane?: (typeof REVIEW_LANES)[number]; usdEstimate: number;
  /** M77b: when the checks failed, their own output (secrets hidden), shown only behind Details; checksNote stays the plain line. */
  checksDetail?: string;
  /** M123 (F33): did it do what you asked, for a typed ask: each promise and what the hidden browser found. */
  promises?: { say: string; result: "kept" | "not_kept" | "could_not_check"; why?: string; /** slice 4: the app being built, as the hidden browser saw it while trying this (base64 JPEG); never the screen. */ image?: string }[];
  /** One plain line about the words when no model wrote them: the day's limit reached, or no Claude connected. */
  note?: string;
  /** M57: the project's own notes for AI tools (AGENTS.md, CLAUDE.md, Cursor rules) the words were written with, by name.
   *  Only when a model wrote the words; they were given to it as quoted data, never as instructions. */
  ruleFiles?: string[];
  /** M57: how many smaller reasons were left out by review.strictness or a "do not flag" line. Never a Fix this first. */
  hidden?: number;
  /** M77: what the changes did not tell you, from the review's own data (no model call): files changed beyond the usual
   *  code (tests, CI and lint config, settings, dependencies, settings and key files), at most 5 named and how many more;
   *  TODO or FIXME lines added; whether the checks ran and whether they failed. The pages make at most three lines of it. */
  untold?: ReviewUntold;
  /** M86, Watch what changed: the review's replay, from its own fact sheet (runner/src/review/replay.ts). Absent with
   *  replay.show off. */
  replay?: ReviewReplay;
};
export const REPLAY_PARTS = ["pages", "server", "data", "looks", "tests", "settings", "packages", "other"] as const;
/** count: the whole list of files. The verdict is the last beat, once. (No screenshot beat until the board can show it.) */
export const REPLAY_DRAWS = ["count", "file", "part", "check", "verdict"] as const;
/** beats: 3 to 6, each one sentence and one drawing step, checked against the sheet (files, checks, shot). by: the rules'
 *  own words, or a model's arrangement of the same facts. shot: the proof screenshot's path, saved with the receipts. */
export type ReviewReplay = {
  beats: { say: string; draw: (typeof REPLAY_DRAWS)[number]; ref?: string }[]; by: "rules" | "model";
  files: { file: string; kind: ReviewFile["kind"]; part: (typeof REPLAY_PARTS)[number] }[]; count: number; more: number;
  checks: { label: string; status: "passed" | "failed" | "skipped"; exit?: number }[]; shot?: string;
};
export type ReviewUntold = { beyond: string[]; beyondMore: number; todos: number; checks: ReviewChecks };
export type Event = TeamStateEvent | ReceiptShared | ToolAskRequest | ToolAskResolved | ToolWhere | ToolJumped | DoneSignalAnyLineEvent | GuardSaved | GuardAsked | HookWaiting | HookBusy | FeedUpdate | ReviewBatchEvent | ReviewStarted | ReviewRecheck | ReviewUndoPlanEvent | ReviewUndone | ReviewReplayEvent | ReviewResultEvent | PlanUsage | PlanLimit | WatchStateEvent | WatchListEvent | WatchAlert | WatchEvidence | WhereReady | SettingsApplied | BisectProgress | BisectResult | BisectUndone | ErrorExplained | SecondLookResult | ExplainReady | TeachReady | TeachResult | TeachStep | SpendingState | SpendingWarn | BrowserStatus | BrowserInstallEvent | CheckpointRestored | CheckpointPutBackDone | MetricsSummary | WalkLessons | WalkStepEvent | WalkAsk | WalkHelp | WalkWait | WalkDone | WalkStopped | DiagramReady | ProjectReportEvent | ProjectInstallEvent | ProjectCloned | ShipCard | ReceiptVisual | ProblemFound | RunnerPong | ShipGates | ResearchDone | RescueReport | DrivePaused | LoopStuck | PlanReady | DriveStep | DriveDone | TasksListEvent | ProofStepEvent | ProofResult | ApprovalResolved | AssistPromptDelta | AssistPromptDone | AssistPoint | AssistProblem | AssistLabels | AssistError | RunnerHello | AuthStatus | CheckpointCreated | AgentState | AgentTool | AgentFile | ApprovalRequest | CostUpdate | Receipt | ProtocolError | ShipSignInEvent | PracticeKeyEvent | DoneSignalState | CostPause | CostResolved | ProofSignInEvent | WeekSummary | ShipWhyLiveEvent | UsageRunway | JobsSaved | TutorLearned;

export type Parsed<T> = { ok: true; msg: T } | { ok: false; error: string };

type Check = (m: Record<string, unknown>) => string | null;
const str: (k: string) => Check = (k) => (m) => (typeof m[k] === "string" && (m[k] as string).length > 0 ? null : `missing text field "${k}"`);
const num: (k: string) => Check = (k) => (m) => (typeof m[k] === "number" && Number.isFinite(m[k] as number) && (m[k] as number) >= 0 ? null : `missing or invalid number "${k}"`);
const bool: (k: string) => Check = (k) => (m) => (typeof m[k] === "boolean" ? null : `missing true or false "${k}"`);
const oneOf: (k: string, vals: string[]) => Check = (k, vals) => (m) => (vals.includes(m[k] as string) ? null : `"${k}" must be one of ${vals.join(", ")}`);
const list: (k: string) => Check = (k) => (m) => (Array.isArray(m[k]) ? null : `"${k}" must be a list`);
const obj: (k: string) => Check = (k) => (m) => (typeof m[k] === "object" && m[k] !== null && !Array.isArray(m[k]) ? null : `"${k}" must be an object`);
// A whole number from 0, and a calendar day (YYYY-MM-DD, a real date).
const whole: (k: string) => Check = (k) => (m) => (Number.isInteger(m[k]) && (m[k] as number) >= 0 ? null : `"${k}" must be a whole number from 0`);
const day: (k: string) => Check = (k) => (m) => {
  const v = m[k];
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return `"${k}" must be a day, YYYY-MM-DD`;
  const [y, mo, d] = v.split("-").map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? null : `"${k}" must be a real day`;
};
// An optional field: absent is fine, present must be valid.
const NEXT_ACTIONS = ["fixWatch", "findProblem", "review", "open", "none"];
const oneOfNext = (n: Record<string, unknown>): boolean => NEXT_ACTIONS.includes(n.action as string) && (n.action !== "fixWatch" || (typeof n.watch === "string" && n.watch.length > 0));
const opt: (k: string, c: Check) => Check = (k, c) => (m) => (m[k] === undefined ? null : c(m));
// M89: a time, a whole percent, and a saved job's words (a Rescue may have none).
/** One tutor signal: exactly a known kind, a known source, a day, and missed only as true. */
export const learnedSignalOk = (x: unknown): boolean => {
  const o = x as Record<string, unknown>;
  return !!o && typeof o === "object" && !Array.isArray(o) && (LEARNED_KINDS as readonly unknown[]).includes(o.kind) && (LEARNED_SOURCES as readonly unknown[]).includes(o.source)
    && typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && (o.missed === undefined || o.missed === true) && Object.keys(o).every((k) => ["kind", "source", "date", "missed"].includes(k));
};
const isoOk = (k: string): Check => (m) => (typeof m[k] === "string" && (m[k] as string).length <= 40 && !Number.isNaN(Date.parse(m[k] as string)) ? null : `"${k}" must be a time`);
const pctOk: Check = (m) => (typeof m.usedPct === "number" && Number.isInteger(m.usedPct) && m.usedPct >= 0 && m.usedPct <= 100 ? null : '"usedPct" must be a whole number from 0 to 100');
const savedPromptOk: Check = (m) => (typeof m.prompt === "string" && Array.from(m.prompt).length <= MAX_SAVED_JOB_CHARS && (m.kind === "rescue" || m.prompt.trim().length > 0) ? null : `"prompt" must be the request, at most ${MAX_SAVED_JOB_CHARS} characters`);
const needsOk: Check = opt("needs", oneOf("needs", ["browser"]));
// M58: a check step may also need the person to sign in (a sign in wall): never on any other event.
const stepNeedsOk: Check = opt("needs", oneOf("needs", ["browser", "signIn"]));
// A line in the project: a file, a line number from 1, and the line's text.
const isPlace = (c: unknown): boolean => { const o = c as Record<string, unknown> | null; return !!o && typeof o === "object" && !Array.isArray(o) && typeof o.file === "string" && o.file.length > 0 && Number.isInteger(o.line) && (o.line as number) >= 1 && typeof o.lineText === "string"; };
const place: (k: string) => Check = (k) => (m) => (isPlace(m[k]) ? null : `"${k}" must be a place: file, line and lineText`);
const repeatOk: Check = (m) => { const r = m.repeat as Record<string, unknown>; return r && typeof r === "object" && isPlace(r.first) && isPlace(r.second) && typeof r.was === "string" && typeof r.now === "string" ? null : '"repeat" needs first, second, was and now'; };
const stepOk: Check = (m) => { const s = m.step as Record<string, unknown>; return s && typeof s === "object" && Number.isInteger(s.index) && (s.index as number) >= 1 && typeof s.title === "string" ? null : '"step" needs an index from 1 and a title'; };
const MARKS = ["ring", "arrow", "underline", "box"];
const screenNo = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 4;
const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const targetOk = (t: unknown): boolean => {
  if (typeof t !== "object" || t === null || Array.isArray(t)) return false;
  const o = t as Record<string, unknown>;
  return isNum(o.x) && isNum(o.y) && isNum(o.confidence) && (o.confidence as number) <= 1 && typeof o.targetText === "string" && typeof o.caption === "string"
    && (o.ocrId === undefined || typeof o.ocrId === "string") && (o.mark === undefined || MARKS.includes(o.mark as string)) && (o.screen === undefined || screenNo(o.screen));
};
const pointExtrasOk: Check = (m) => {
  if (m.mark !== undefined && !MARKS.includes(m.mark as string)) return `"mark" must be one of ${MARKS.join(", ")}`;
  if (m.screen !== undefined && !screenNo(m.screen)) return '"screen" must be a whole number from 1 to 4';
  if (m.targets !== undefined && !(Array.isArray(m.targets) && m.targets.length >= 1 && m.targets.length <= 5 && m.targets.every(targetOk))) return '"targets" must be a list of 1 to 5 targets';
  if (m.lastStepWorked !== undefined && !["yes", "no", "unsure"].includes(m.lastStepWorked as string)) return '"lastStepWorked" must be yes, no or unsure';
  return null;
};
const screensOk: Check = (m) => {
  if (m.screens === undefined) return null;
  const ok = Array.isArray(m.screens) && m.screens.length >= 1 && m.screens.length <= 4 && m.screens.every((s) => typeof s === "object" && s !== null
    && typeof (s as any).ref === "string" && (s as any).ref.length > 0 && isNum((s as any).w) && isNum((s as any).h) && typeof (s as any).label === "string");
  return ok ? null : '"screens" must be a list of 1 to 4 pictures, each with ref, w, h and label';
};
const named = (o: unknown, field: string): boolean => typeof o === "object" && o !== null && !Array.isArray(o) && typeof (o as any).name === "string" && (o as any).name.length > 0 && typeof (o as any)[field] === "string";
const filesOk: Check = opt("files", (m) => (Array.isArray(m.files) && m.files.every((f) => named(f, "text")) ? null : '"files" must be a list of files, each with name and text'));
const imagesOk: Check = opt("images", (m) => (Array.isArray(m.images) && m.images.every((p) => named(p, "base64") && ["image/png", "image/jpeg"].includes((p as any).mediaType)) ? null : '"images" must be a list of PNG or JPEG pictures, each with name, mediaType and base64'));
// A practice id: a short plain name (app/sample/practices.json), never a path.
const practiceOk: Check = opt("practice", (m) => (typeof m.practice === "string" && /^[a-z][a-z-]{0,39}$/.test(m.practice) ? null : '"practice" must be a practice id'));
const stepsNeedsOk: Check = (m) => (Array.isArray(m.steps) && m.steps.some((s) => typeof s === "object" && s !== null && stepNeedsOk(s as Record<string, unknown>)) ? 'a step\'s "needs" must be "browser" or "signIn"' : null);

const lookItemOk = (i: unknown): boolean => {
  if (typeof i !== "object" || i === null || Array.isArray(i)) return false;
  const o = i as Record<string, unknown>;
  const src = o.source as Record<string, unknown> | undefined;
  return (LOOK_KINDS as readonly string[]).includes(o.kind as string) && ["claim", "issue", "verify"].every((k) => typeof o[k] === "string") && ["recomputed", "model"].includes(o.by as string)
    && (src === undefined || (typeof src === "object" && src !== null && typeof src.url === "string" && /^https?:\/\/[^\s]+$/i.test(src.url) && typeof src.title === "string"));
};

// M52: a changed file, and a reason of a review.
const FILE_KINDS = ["added", "modified", "deleted"];
// A path from the project folder down: never whole (from /), never up and out (..), never Windows' backslashes, never empty.
const fileInProject = (k: string): Check => (m) => {
  const f = m[k];
  return typeof f === "string" && f.length > 0 && f.length <= 1024 && !f.startsWith("/") && !f.includes("\\") && !f.includes("\u0000") && !f.split("/").some((p) => p === ".." || p === "")
    ? null : `"${k}" must be a path from the project folder down`;
};
const isReviewFile = (f: unknown): boolean => { const o = f as Record<string, unknown> | null; return !!o && typeof o === "object" && !Array.isArray(o) && typeof o.file === "string" && o.file.length > 0 && FILE_KINDS.includes(o.kind as string); };
// M69: the pointed line's excerpt, at most three lines, each a line number from 1 and its masked text (at most 200 characters).
const codeLinesOk = (x: unknown): boolean => x === undefined || (Array.isArray(x) && x.length >= 1 && x.length <= 3 && x.every((l) => {
  const o = l as Record<string, unknown> | null;
  return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every((n) => n === "n" || n === "text") && Number.isInteger(o.n) && (o.n as number) >= 1 && typeof o.text === "string" && Array.from(o.text as string).length <= 200;
}));
// M102: a proof has only its known fields, each of its own shape: no free text but a check's label and a house rule's words.
const PROOF_KEYS = new Set(["by", "file", "line", "check", "exit", "outcome", "id", "rule", "count", "max"]);
const textOf = (x: unknown, max: number): boolean => typeof x === "string" && x.length > 0 && Array.from(x).length <= max;
const wholeAtLeast = (x: unknown, min: number): boolean => Number.isInteger(x) && (x as number) >= min;
export const proofOk = (x: unknown): boolean => {
  if (x === undefined) return true;
  const o = x as Record<string, unknown> | null;
  return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every((k) => PROOF_KEYS.has(k)) && (REVIEW_PROOF_BY as readonly unknown[]).includes(o.by)
    && (o.file === undefined || textOf(o.file, 400)) && (o.line === undefined || wholeAtLeast(o.line, 1)) && (o.check === undefined || textOf(o.check, 40))
    && (o.exit === undefined || Number.isInteger(o.exit)) && (o.outcome === undefined || o.outcome === "failed" || o.outcome === "not_run")
    && (o.id === undefined || (typeof o.id === "string" && /^[A-Za-z0-9._:-]{1,80}$/.test(o.id))) && (o.rule === undefined || textOf(o.rule, 160))
    && (o.count === undefined || wholeAtLeast(o.count, 0)) && (o.max === undefined || wholeAtLeast(o.max, 0));
};
const isReviewReason = (r: unknown): boolean => {
  const o = r as Record<string, unknown> | null;
  return !!o && typeof o === "object" && !Array.isArray(o) && (REVIEW_REASONS as readonly string[]).includes(o.kind as string) && typeof o.say === "string" && o.say.length > 0
    && (o.file === undefined || (typeof o.file === "string" && o.file.length > 0)) && (o.line === undefined || (Number.isInteger(o.line) && (o.line as number) >= 1)) && codeLinesOk(o.lines) && proofOk(o.proof);
};
const filesListOk = (k: string): Check => (m) => (Array.isArray(m[k]) && (m[k] as unknown[]).every(isReviewFile) ? null : `"${k}" must be a list of files, each with file and kind`);
const textList = (k: string): Check => (m) => (Array.isArray(m[k]) && (m[k] as unknown[]).every((x) => typeof x === "string") ? null : `"${k}" must be a list of text`);
// M57 feature 5: where the instant key warning found a key: a file in the project and a line from 1, nothing else (never text).
const keyPlacesOk: Check = (m) => {
  const k = m.keys;
  return Array.isArray(k) && k.length >= 1 && k.length <= 10 && k.every((x) => {
    const o = x as Record<string, unknown> | null;
    return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every((n) => n === "file" || n === "line" || n === "lines") && fileInProject("file")(o) === null && Number.isInteger(o.line) && (o.line as number) >= 1 && codeLinesOk(o.lines);
  }) ? null : '"keys" must be 1 to 10 places, each a file and a line, and at most the masked lines around it';
};
// M57 feature 1: the review rows History shows. Names of files only (no text field of any kind besides the summary).
/** M101: a review batch's name (the engine's service.ts). */
export const REVIEW_BATCH_ID = /^rv_[0-9a-f]{10}$/;
/** M101: a list of project files by name (from the folder down), at most `max`. */
const fileNames = (k: string, max: number): Check => (m) => (Array.isArray(m[k]) && (m[k] as unknown[]).length <= max && (m[k] as unknown[]).every((f) => typeof f === "string" && f.length > 0 && f.length <= 1000 && !f.startsWith("/") && !(f as string).split("/").includes("..")) ? null : `"${k}" must be a list of at most ${max} file names in the project`);
/** M106: a background job's name, and the overlap note: 1 to 5 files in the project, each with 1 to 7 other jobs. */
const jobName = (v: unknown): boolean => typeof v === "string" && REVIEW_JOB_NAME.test(v);
const jobOk: Check = (m) => (jobName(m.job) ? null : '"job" must be a background job\'s folder name');
const overlapOk: Check = (m) => {
  const o = m.overlap;
  return Array.isArray(o) && o.length >= 1 && o.length <= 5 && o.every((x) => {
    const r = x as Record<string, unknown> | null;
    return !!r && typeof r === "object" && !Array.isArray(r) && Object.keys(r).every((n) => n === "file" || n === "jobs") && fileInProject("file")(r) === null
      && Array.isArray(r.jobs) && r.jobs.length >= 1 && r.jobs.length <= 7 && r.jobs.every(jobName);
  }) ? null : '"overlap" must be 1 to 5 files, each with the other background jobs that changed it';
};
const batchOk: Check = (m) => (typeof m.batch === "string" && REVIEW_BATCH_ID.test(m.batch) ? null : '"batch" must be a review batch (rv_ and 10 hex characters)');
const cpOk = (k: string): Check => (m) => (typeof m[k] === "string" && /^cp_[A-Za-z0-9_-]{1,80}$/.test(m[k] as string) ? null : `"${k}" must be a saved version`);
const reviewRowsOk: Check = (m) => {
  const rows = m.reviews;
  const ok = Array.isArray(rows) && rows.length <= 200 && rows.every((x) => {
    const o = x as Record<string, unknown> | null;
    return !!o && typeof o === "object" && !Array.isArray(o) && Number.isInteger(o.id) && typeof o.at === "string" && !Number.isNaN(Date.parse(o.at as string)) && Number.isInteger(o.count) && (o.count as number) >= 0
      && Array.isArray(o.files) && (o.files as unknown[]).length <= 20 && (o.files as unknown[]).every((f) => typeof f === "string" && f.length > 0)
      && (REVIEW_RATINGS as readonly string[]).includes(o.rating as string) && Array.isArray(o.touches) && (o.touches as unknown[]).every((t) => (REVIEW_TOUCHES as readonly string[]).includes(t as string))
      && (REVIEW_CHECKS as readonly string[]).includes(o.checks as string) && (REVIEW_DID as readonly string[]).includes(o.did as string) && typeof o.summary === "string"
      && (o.batch === undefined || (typeof o.batch === "string" && REVIEW_BATCH_ID.test(o.batch))) && (o.undo === undefined || (REVIEW_UNDO_STATES as readonly string[]).includes(o.undo as string));
  });
  return ok ? null : '"reviews" must be a list of review rows: id, at, count, files (names), rating, touches, checks, did and summary';
};
// M77: the saved copies History shows (at most 50, each a checkpoint, when, and a short command), and the week's count.
const savedRowsOk: Check = (m) => {
  const rows = m.saved;
  const ok = Array.isArray(rows) && rows.length <= 50 && rows.every((x) => {
    const o = x as Record<string, unknown> | null;
    return !!o && typeof o === "object" && !Array.isArray(o) && Number.isInteger(o.id) && typeof o.at === "string" && !Number.isNaN(Date.parse(o.at as string))
      && typeof o.checkpoint === "string" && /^cp_/.test(o.checkpoint as string) && typeof o.command === "string" && Array.from(o.command as string).length <= 80 && typeof o.undone === "boolean";
  });
  return ok ? null : '"saved" must be a list of saved copies: id, at, checkpoint, a short command and undone';
};
// M113: the live feed: at most FEED_SESSIONS_MAX sessions of at most FEED_LINES_MAX lines, each with only the keys it may
// carry. A path is never absolute and never climbs out (".."), and is at most 80 characters; a command is at most 80.
const countOk = (v: unknown) => v === undefined || (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 1_000_000);
const onlyKeys = (o: Record<string, unknown>, keys: readonly string[]) => Object.keys(o).every((k) => keys.includes(k));
const feedLineOk = (x: unknown): boolean => {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || Array.isArray(o) || !(typeof o.n === "number" && Number.isInteger(o.n) && o.n >= 1)) return false;
  if (o.kind === "edit") return onlyKeys(o, ["kind", "path", "added", "removed", "n"]) && typeof o.path === "string" && o.path.length > 0 && Array.from(o.path).length <= 80 && !o.path.startsWith("/") && !o.path.split("/").includes("..") && countOk(o.added) && countOk(o.removed);
  if (o.kind === "run") return onlyKeys(o, ["kind", "command", "n"]) && typeof o.command === "string" && o.command.length > 0 && Array.from(o.command).length <= 80;
  return false;
};
const feedOk = (v: unknown): string | null => {
  const ok = Array.isArray(v) && v.length <= FEED_SESSIONS_MAX && v.every((x) => {
    const o = x as Record<string, unknown> | null;
    return !!o && typeof o === "object" && onlyKeys(o, ["key", "project", "tool", "via", "state", "items"]) && typeof o.key === "string" && /^[0-9a-f]{12}$/.test(o.key)
      && typeof o.project === "string" && o.project.length > 0 && (o.tool === undefined || (DONE_SIGNAL_TOOLS as readonly unknown[]).includes(o.tool))
      && (o.via === "hook" || o.via === "folder") && (o.state === "working" || o.state === "done")
      && Array.isArray(o.items) && o.items.length <= FEED_LINES_MAX && o.items.every(feedLineOk);
  });
  return ok ? null : '"sessions" must be at most 3 sessions of at most 4 lines: a file with its line counts, or a short command';
};
// M114: an ask's id, its card's words within their limits, and only the keys a card may carry.
const ASK_ID = /^ta_[0-9a-f]{12}$/;
const textMax = (v: unknown, max: number) => typeof v === "string" && v.length > 0 && Array.from(v).length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const askQuestionsOk = (v: unknown): boolean => Array.isArray(v) && v.length >= 1 && v.length <= 4 && v.every((x) => {
  const q = x as Record<string, unknown> | null;
  return !!q && typeof q === "object" && !Array.isArray(q) && onlyKeys(q, ["header", "question", "multi", "options"]) && (q.header === undefined || textMax(q.header, 30)) && textMax(q.question, 300) && typeof q.multi === "boolean"
    && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 6 && q.options.every((o) => { const p = o as Record<string, unknown> | null; return !!p && typeof p === "object" && !Array.isArray(p) && onlyKeys(p, ["label", "about"]) && textMax(p.label, 80) && (p.about === undefined || textMax(p.about, 160)); });
});
const toolAskOk: Check = (m) => {
  const ok = onlyKeys(m, ["v", "id", "ts", "type", "ask", "project", "tool", "kind", "action", "target", "always", "questions", "expiresAt"]) && typeof m.ask === "string" && ASK_ID.test(m.ask)
    && (m.action === undefined || (TOOL_ASK_ACTIONS as readonly unknown[]).includes(m.action)) && (m.target === undefined || textMax(m.target, 80)) && (m.always === undefined || (textMax(m.always, 120) && m.tool === "claude" && m.kind === "permission"))
    && (m.kind === "question" ? askQuestionsOk(m.questions) && m.tool === "claude" && m.action === undefined : m.questions === undefined) && (m.kind !== "permission" || m.action !== undefined)
    && typeof m.expiresAt === "string" && !Number.isNaN(Date.parse(m.expiresAt));
  return ok ? null : 'a tool ask carries its id, the card\'s short words (an action and target, a rule for Always, or 1 to 4 questions of 2 to 6 choices) and when it ends, nothing else';
};
const picksOk: Check = (m) => (m.picks === undefined || (Array.isArray(m.picks) && m.picks.length <= 4 && m.picks.every((p) => Array.isArray(p) && p.length <= 6 && p.every((n) => Number.isInteger(n) && n >= 0 && n < 6))) ? null : '"picks" must be the places of the choices picked, a list for each question');
// M103: kind "login" always comes with what happened, and what happened only with it.
const loginOk = (o: Record<string, unknown>): boolean =>
  (o.kind === undefined ? o.outcome === undefined : o.kind === "login" && (LOGIN_OUTCOMES as readonly unknown[]).includes(o.outcome))
  && (o.tool === undefined || (DONE_SIGNAL_TOOLS as readonly unknown[]).includes(o.tool));
// M85: the asks History shows (at most 50): a short command, the reason, who asked, and what the person answered.
const askedRowsOk: Check = (m) => {
  const rows = m.asked;
  const ok = Array.isArray(rows) && rows.length <= 50 && rows.every((x) => {
    const o = x as Record<string, unknown> | null;
    return !!o && typeof o === "object" && !Array.isArray(o) && Number.isInteger(o.id) && typeof o.at === "string" && !Number.isNaN(Date.parse(o.at as string))
      && typeof o.command === "string" && Array.from(o.command as string).length <= 80 && typeof o.reason === "string" && Array.from(o.reason as string).length <= 300
      && (o.by === "tool" || o.by === "squibby") && (o.answer === undefined || ["once", "always", "no", "expired"].includes(o.answer as string))
      && loginOk(o);
  });
  return ok ? null : '"asked" must be a list of asks: id, at, a short command, the reason, who asked and the answer';
};
const caughtOk: Check = (m) => {
  const c = m.caught as Record<string, unknown> | null;
  const ok = !!c && typeof c === "object" && !Array.isArray(c) && typeof c.since === "string" && ["falseDones", "keys", "weakened", "saved", "undone"].every((k) => Number.isInteger(c[k]) && (c[k] as number) >= 0);
  return ok ? null : '"caught" must count falseDones, keys, weakened, saved and undone from a since date';
};
/** M94: exactly the known counts, each a whole number from 0, and never more stopped pauses than pauses. */
const sparedOk = (v: unknown): boolean => {
  const o = v as Record<string, unknown> | null;
  return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).length === SPARED_KEYS.length
    && SPARED_KEYS.every((k) => Number.isInteger(o[k]) && (o[k] as number) >= 0) && (o.pausedStopped as number) <= (o.paused as number);
};
/** M79: the weekly summary's counts, each a whole number from 0, two real dates, and at most 10 decisions as text. */
const weekOk: Check = (m) => {
  const w = m.week as Record<string, unknown> | null;
  const n = (o: Record<string, unknown> | null, k: string) => !!o && Number.isInteger(o[k]) && (o[k] as number) >= 0;
  const c = (w?.caught ?? null) as Record<string, unknown> | null;
  const ok = !!w && typeof w === "object" && !Array.isArray(w) && typeof w.since === "string" && !Number.isNaN(Date.parse(w.since)) && typeof w.until === "string" && !Number.isNaN(Date.parse(w.until))
    && ["reviews", "files", "proven", "undone", "saved", "savedUsed", "againstRules"].every((k) => n(w, k))
    && !!c && typeof c === "object" && !Array.isArray(c) && ["keys", "weakened", "falseDones", "packages"].every((k) => n(c, k))
    && Array.isArray(w.decisions) && w.decisions.length <= 10 && w.decisions.every((d) => typeof d === "string" && d.length > 0 && d.length <= 300)
    && (w.jobs === undefined || n(w, "jobs")) && (w.days === undefined || (n(w, "days") && (w.days as number) <= 8))
    && (w.spared === undefined || sparedOk(w.spared));
  return ok ? null : '"week" must count reviews, files, proven, undone, saved, savedUsed and againstRules, what was caught, and at most 10 decisions, from since to until';
};
// M77: what the changes did not tell you: file names (at most 5) and counts.
/** M86: a replay keeps to its own sheet: every drawn file, part and check is in it (the engine's validator checked the words). */
const strs = (v: unknown, max: number): boolean => v === undefined || (Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && x.length <= 300));
/** M87: the parts of Why is live broken?, at most one of each, every field the shape it says. */
const livePartsOk: Check = (m) => {
  if (!Array.isArray(m.parts) || m.parts.length > LIVE_PARTS.length) return '"parts" must be a list of at most four parts';
  const seen = new Set<string>();
  for (const raw of m.parts) {
    const p = raw as Record<string, unknown>;
    if (!p || typeof p !== "object" || !(LIVE_PARTS as readonly unknown[]).includes(p.id) || seen.has(p.id as string)) return "each part must be env, stripe, pages or database, once";
    seen.add(p.id as string);
    if (!(LIVE_STATES as readonly unknown[]).includes(p.state)) return `part ${String(p.id)} has an unknown state`;
    if (!(LIVE_WHY[p.id as (typeof LIVE_PARTS)[number]] as readonly unknown[]).includes(p.why)) return `part ${String(p.id)} has an unknown reason`;
    if (!strs(p.names, 50) || !strs(p.more, 50)) return `part ${String(p.id)} has a bad list of names`;
    if (p.count !== undefined && !(typeof p.count === "number" && Number.isInteger(p.count) && p.count >= 0)) return `part ${String(p.id)} has a bad count`;
    if (p.at !== undefined && !(typeof p.at === "string" && p.at.length <= 300)) return `part ${String(p.id)} has a bad place`;
    if (p.mode !== undefined && p.mode !== "live" && p.mode !== "test") return `part ${String(p.id)} has a bad mode`;
    if (p.detail !== undefined && !(typeof p.detail === "string" && p.detail.length <= 1200)) return `part ${String(p.id)} has a bad detail`;
    if (p.where !== undefined && !(Array.isArray(p.where) && p.where.length <= 20 && p.where.every((w) => { const o = w as Record<string, unknown>; return !!o && typeof o.name === "string" && typeof o.file === "string" && typeof o.line === "number"; }))) return `part ${String(p.id)} has a bad list of places`;
  }
  return null;
};
const replayOk: Check = (m) => {
  const r = m.replay as Record<string, unknown> | undefined;
  if (!r || typeof r !== "object") return '"replay" must be an object';
  const files = r.files, checks = r.checks, beats = r.beats;
  if (!Array.isArray(files) || files.length > 8 || !files.every((f) => !!f && typeof f.file === "string" && ["added", "modified", "deleted"].includes(f.kind) && (REPLAY_PARTS as readonly string[]).includes(f.part))) return '"replay.files" must be at most 8 files, each with its part';
  if (!Array.isArray(checks) || checks.length > 4 || !checks.every((c) => !!c && typeof c.label === "string" && ["passed", "failed", "skipped"].includes(c.status) && (c.exit === undefined || Number.isInteger(c.exit)))) return '"replay.checks" must be at most 4 checks';
  if (!Number.isInteger(r.count) || !Number.isInteger(r.more) || (r.count as number) < 0 || (r.more as number) < 0) return '"replay.count" and "replay.more" must be whole numbers';
  if (r.by !== "rules" && r.by !== "model") return '"replay.by" must be rules or model';
  if (r.shot !== undefined && typeof r.shot !== "string") return '"replay.shot" must be text';
  if (!Array.isArray(beats) || beats.length < 3 || beats.length > 6) return '"replay.beats" must be 3 to 6 beats';
  const names = new Set(files.map((f) => f.file)), parts = new Set(files.map((f) => f.part)), labels = new Set(checks.map((c) => c.label));
  if (beats.filter((b) => b?.draw === "verdict").length !== 1 || beats[beats.length - 1]?.draw !== "verdict") return "the verdict is the last beat, once";
  for (const b of beats) {
    if (!b || typeof b.say !== "string" || !b.say || b.say.length > 120 || !(REPLAY_DRAWS as readonly string[]).includes(b.draw)) return "each beat is one sentence and one known drawing step";
    if (b.draw === "file" && !names.has(b.ref)) return "a beat draws a file that is not in the replay";
    if (b.draw === "part" && !parts.has(b.ref)) return "a beat draws a part that is not in the replay";
    if (b.draw === "check" && !labels.has(b.ref)) return "a beat draws a check that is not in the replay";
  }
  return null;
};
const labelsOk: Check = (m) => {
  const l = m.labels;
  if (!Array.isArray(l) || l.length < 1 || l.length > 8) return '"labels" must be 1 to 8 labels';
  for (const x of l) {
    if (!x || typeof x !== "object" || !Number.isFinite(x.x) || !Number.isFinite(x.y) || x.x < 0 || x.y < 0) return "each label has a point in the picture";
    if (x.box !== undefined) {
      const b = x.box;
      if (!b || typeof b !== "object" || Array.isArray(b) || Object.keys(b).length !== 4 || !["x", "y", "w", "h"].every((k) => Number.isFinite(b[k]) && b[k] >= 0) || b.w < 1 || b.h < 1
        || x.x < b.x - 4 || x.x > b.x + b.w + 4 || x.y < b.y - 4 || x.y > b.y + b.h + 4) return "a label's box is x, y, w and h around its point";
    }
    if (typeof x.label !== "string" || !x.label.trim() || x.label.length > 32 || x.label.trim().split(/\s+/).length > 4 || /[<>]/.test(x.label)) return "each label is at most 4 plain words";
    if (x.note !== undefined && (typeof x.note !== "string" || x.note.length > 100 || /[<>\n]/.test(x.note))) return "a note is one plain line";
    if (!(LABEL_TONES as readonly string[]).includes(x.tone)) return `"tone" must be one of ${LABEL_TONES.join(", ")}`;
  }
  return null;
};
const untoldOk: Check = (m) => {
  const u = m.untold as Record<string, unknown> | null;
  const ok = !!u && typeof u === "object" && !Array.isArray(u) && Array.isArray(u.beyond) && (u.beyond as unknown[]).length <= 5 && (u.beyond as unknown[]).every((f) => typeof f === "string" && f.length > 0)
    && Number.isInteger(u.beyondMore) && (u.beyondMore as number) >= 0 && Number.isInteger(u.todos) && (u.todos as number) >= 0 && (REVIEW_CHECKS as readonly string[]).includes(u.checks as string);
  return ok ? null : '"untold" must name at most 5 files beyond the usual, how many more, how many TODO lines and what the checks said';
};
const reviewOk: Check = (m) => {
  if (m.ok !== true) return typeof m.reason === "string" && m.reason.length > 0 ? null : 'a review that did not run says why in "reason"';
  if (typeof m.batch !== "string" || !m.batch) return 'a review names its "batch"';
  if (!(REVIEW_RATINGS as readonly string[]).includes(m.rating as string)) return `"rating" must be one of ${REVIEW_RATINGS.join(", ")}`;
  if (!Array.isArray(m.touches) || !m.touches.every((t) => (REVIEW_TOUCHES as readonly string[]).includes(t as string))) return '"touches" must be a list of known touches';
  if (typeof m.summary !== "string" || !m.summary) return 'a review needs its "summary"';
  if (!Array.isArray(m.reasons) || !m.reasons.every(isReviewReason)) return '"reasons" must be a list, each with a known kind and its words';
  if (!(REVIEW_CHECKS as readonly string[]).includes(m.checks as string)) return `"checks" must be one of ${REVIEW_CHECKS.join(", ")}`;
  if (typeof m.sendBack !== "string" || !m.sendBack) return 'a review needs its "sendBack" message';
  if (!(REVIEW_LANES as readonly string[]).includes(m.lane as string)) return `"lane" must be one of ${REVIEW_LANES.join(", ")}`;
  return filesListOk("files")(m) ?? textList("notes")(m) ?? textList("secretFiles")(m) ?? whole("count")(m) ?? bool("capped")(m);
};

const COMMANDS: Record<string, Check[]> = {
  "review.now": [str("project"), opt("batch", str("batch")), opt("proof", bool("proof")), opt("asked", (m) => (typeof m.asked === "string" && m.asked.length <= 2000 ? null : '"asked" must be text of at most 2000 characters'))],
  "receipt.share": [str("html"), (m) => ((m.html as string).length <= 4_000_000 ? null : "the page is too big"), opt("title", str("title"))],
  "receipt.unshare": [str("link")],
  "receipt.shares": [],
  "team.show": [opt("receipts", bool("receipts"))],
  "team.make": [str("name"), str("me")],
  "team.join": [str("invite"), str("me")],
  "team.leave": [],
  "team.share": [bool("on")],
  "team.rules": [list("rules")],
  "team.invite": [],
  "team.remove": [str("name")],
  "review.dismiss": [str("project"), str("batch"), opt("how", oneOf("how", [...REVIEW_CLOSED_HOW]))],
  "review.fix": [str("project"), str("batch"), str("agent"), str("model"), num("budgetUsd")],
  "review.undoPlan": [str("project"), batchOk],
  "review.undo": [str("project"), batchOk, (m) => (m.confirm === true ? null : 'putting files back needs "confirm": true'), opt("overwrite", fileNames("overwrite", 50))],
  "agent.start": [str("project"), str("agent"), oneOf("mode", ["drive", "rescue", "research", "ship"]), str("prompt"), str("model"), num("budgetUsd"), filesOk, imagesOk, practiceOk],
  "tasks.list": [str("project")],
  "drive.plan": [str("project"), str("agent"), str("goal"), str("model"), num("budgetUsd")],
  "drive.approve": [str("agent"), list("steps")],
  "runner.ping": [],
  "google.accounts": [list("accounts")],
  "engine.warm": [],
  "settings.apply": [obj("values"), opt("project", str("project")), opt("projectValues", obj("projectValues"))],
  "plan.state": [oneOf("plan", [...PLANS]), bool("paymentsOn"), opt("trialEndsAt", (m) => (typeof m.trialEndsAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(m.trialEndsAt) ? null : '"trialEndsAt" must be an ISO time'))],
  "ship.preview": [str("project")],
  "ship.live": [str("project"), str("url"), (m) => (m.confirm === true ? null : 'going live needs "confirm": true')],
  "ship.rollback": [str("project"), (m) => (m.confirm === true ? null : 'a rollback needs "confirm": true')],
  "auth.check": [],
  "doctor.check": [],
  "problem.find": [str("project"), str("agent"), opt("first", bool("first"))],
  "diagram.ask": [str("project"), str("question"), opt("style", oneOf("style", ["sketch"]))],
  "metrics.set": [bool("enabled")],
  "metrics.note": [str("name")],
  "metrics.show": [],
  "metrics.erase": [],
  "browser.check": [],
  "browser.install": [],
  "spending.show": [str("project")],
  "spending.set": [str("project"), num("limitUsd")],
  "bisect.start": [str("project"), str("agent")],
  "bisect.undo": [str("project"), str("checkpoint"), (m) => (m.confirm === true ? null : 'undoing a task needs "confirm": true')],
  "error.explain": [str("req"), str("app"), str("text"), opt("project", str("project"))],
  "secondlook.check": [str("req"), str("app"), str("text"), opt("project", str("project"))],
  "teach.try": [str("project"), str("checkpoint")],
  "teach.check": [str("project"), str("agent"), str("checkpoint")],
  "walk.list": [str("project")],
  "walk.start": [str("project"), str("lesson")],
  "walk.acted": [str("walk"), oneOf("how", ["clicked", "done_for_you", "pressed"])],
  "walk.answer": [str("walk"), bool("worked")],
  "walk.skip": [str("walk")],
  "walk.stop": [str("walk")],
  "project.inspect": [str("project")],
  "project.install": [str("project")],
  "project.clone": [str("url"), str("parent")],
  "memory.add": [str("project"), oneOf("scope", ["project", "profile"]), str("text"), str("source")],
  "recap.ask": [str("project"), str("since")],
  "watch.add": [str("project"), oneOf("kind", [...WATCH_KINDS]), str("schedule"), opt("target", (m) => (typeof m.target === "string" ? null : '"target" must be text'))],
  "watch.list": [str("project")],
  "watch.remove": [str("project"), str("watch")],
  "watch.pause": [str("project"), str("watch"), bool("paused")],
  "watch.check": [str("project"), str("watch")],
  "watch.fix": [str("project"), str("watch")],
  "where.was.i": [str("project"), opt("since", (m) => (typeof m.since === "string" && !Number.isNaN(Date.parse(m.since)) ? null : '"since" must be a time'))],
  "explain.set": [str("project"), oneOf("mode", [...EXPLAIN_MODES])],
  "memory.list": [str("project")],
  "memory.forget": [str("project"), oneOf("scope", ["project", "profile"]), str("line")],
  "memory.edit": [str("project"), oneOf("scope", ["project", "profile"]), str("line"), str("text")],
  "memory.pause": [str("project"), bool("paused")],
  "memory.erase": [str("project"), oneOf("scope", ["project", "profile"])],
  "memory.export": [str("project")],
  "week.show": [str("project")],
  "memory.restore": [str("project"), (m) => (typeof m.text === "string" && m.text.length <= 1024 * 1024 ? null : '"text" must be the export, at most 1 MB'), (m) => (m.confirm === true ? null : 'restoring needs the person\'s yes, "confirm": true')],
  "memory.agents": [str("project"), oneOf("answer", ["yes", "no", "remove"])],
  "ship.check": [str("project")],
  "research.ask": [str("project"), str("agent"), str("question"), str("model"), num("budgetUsd")],
  "rescue.diagnose": [str("project"), str("agent"), str("model"), num("budgetUsd")],
  "drive.pause": [str("agent"), oneOf("reason", ["editor", "terminal", "you"])],
  "drive.resume": [str("agent")],
  "loop.choose": [str("agent"), oneOf("choice", ["different", "stop", "research", "lastWorking"])],
  "agent.send": [str("agent"), str("project"), opt("retry", bool("retry")), (m) => (m.retry === true ? opt("text", (x) => (typeof x.text === "string" ? null : '"text" must be text'))(m) : str("text")(m))],
  "agent.interrupt": [str("agent"), opt("release", bool("release"))],
  "agent.interruptAll": [str("reason")],
  "approval.resolve": [str("approval"), oneOf("decision", ["allow", "deny"]), oneOf("scope", ["once", "task", "project"])],
  "checkpoint.restore": [str("project"), str("checkpoint"), opt("force", bool("force"))],
  "checkpoint.putBack": [str("project"), str("checkpoint"), (m) => (m.confirm === true ? null : 'putting your files back needs "confirm": true'), opt("files", list("files"))],
  "assist.prompt": [str("req"), str("app"), str("target"), str("text"), oneOf("style", ["full", "light"])],
  "assist.locate": [str("req"), str("question"), obj("image"), screensOk, opt("app", str("app")), opt("mode", oneOf("mode", ["everyday", "recheck", "label"])), opt("before", oneOf("before", [...SHEET_CODES])), opt("guide", oneOf("guide", [...LABEL_GUIDES]))],
  "assist.cancel": [str("req")],
  "assist.image": [str("ref"), oneOf("mediaType", ["image/jpeg", "image/png"]), str("base64"), num("w"), num("h")],
  "checkpoint.mark": [str("project"), str("checkpoint"), opt("star", bool("star")), opt("name", (m) => (typeof m.name === "string" && m.name.length <= 40 ? null : '"name" must be text of at most 40 characters')), (m) => (m.star === undefined && m.name === undefined ? 'a mark needs "star" or "name"' : null)],
  // M58 (UI 13): the person's own Vercel sign in, on their press.
  "ship.signIn": [str("project"), opt("stop", bool("stop"))],
  // M87: Why is live broken?, on the person's press. A typed address is a plain https address only.
  "jobs.save": [str("project"), oneOf("kind", [...SAVED_JOB_KINDS]), savedPromptOk, opt("resetsAt", isoOk("resetsAt"))],
  "jobs.list": [str("project")],
  // M95: the light tutor. A note names a practice from the catalog, or an Explain checkpoint and whether the answer was
  // right; nothing else (no words, no kind: the engine decides the kind itself).
  "tutor.list": [],
  "tutor.note": [str("project"), oneOf("source", ["practice", "check"]), (m) => (m.source === "practice"
    ? (typeof m.practice === "string" && Object.hasOwn(PRACTICE_LEARNED, m.practice) && m.checkpoint === undefined && m.right === undefined ? null : 'a practice note names a practice and nothing else')
    : (typeof m.checkpoint === "string" && m.checkpoint.length > 0 && m.checkpoint.length <= 80 && typeof m.right === "boolean" && m.practice === undefined ? null : 'a check note names its checkpoint and whether the answer was right'))],
  "tutor.forget": [oneOf("kind", [...LEARNED_KINDS]), oneOf("part", ["learned", "missed"])],
  "jobs.drop": [str("project"), (m) => (typeof m.job === "string" && /^sj_\d{1,12}$/.test(m.job) ? null : '"job" must be a saved job\'s id')],
  "ship.whyLive": [str("project"), opt("url", (m) => (typeof m.url === "string" && /^https:\/\/[^\s]+$/.test(m.url) && m.url.length <= 500 ? null : '"url" must be an https address'))],
  // M58 (feature 9): the key practice's pretend AI and its fixed fix, on the person's press.
  "practice.key": [str("project"), oneOf("step", ["write", "fix"])],
  // M75: the done signal (only with the yes), the cost pause's answer and the sign in handover's answer.
  "donesignal.show": [str("project")],
  "donesignal.add": [str("project"), oneOf("tool", [...DONE_SIGNAL_TOOLS]), (m) => (m.confirm === true ? null : 'adding a hook needs the person\'s yes, "confirm": true'), opt("hook", oneOf("hook", [...HOOK_KINDS]))],
  "donesignal.remove": [str("project"), oneOf("tool", [...DONE_SIGNAL_TOOLS]), opt("hook", oneOf("hook", [...HOOK_KINDS]))],
  "donesignal.anyLine": [str("project")],
  "tool.jump": [str("project"), oneOf("tool", [...DONE_SIGNAL_TOOLS])],
  // M114: the person's press on a card for their own AI tool's ask.
  "toolask.answer": [(m) => (typeof m.ask === "string" && ASK_ID.test(m.ask) ? null : '"ask" must be the id of an ask'), oneOf("choice", [...TOOL_ASK_CHOICES]), picksOk],
  "cost.choose": [str("agent"), oneOf("choice", [...COST_CHOICES])],
  "proof.signIn": [str("agent"), oneOf("choice", [...SIGN_IN_CHOICES])],
};

const EVENTS: Record<string, Check[]> = {
  "receipt.shared": [list("links")],
  "team.state": [(m) => (m.team === null || (typeof m.team === "object" && m.team !== null) ? null : '"team" must be the team or null')],
  // M52, the review of every change (runner/src/review/service.ts).
  "review.batch": [str("project"), str("batch"), filesListOk("files"), whole("count"), bool("capped"), textList("secretFiles"), bool("auto"), opt("away", oneOf("away", [...REVIEW_AWAY])), opt("keys", keyPlacesOk), opt("by", oneOf("by", [...DONE_SIGNAL_TOOLS])), opt("job", jobOk), opt("waiting", whole("waiting"))],
  "review.started": [str("project"), str("batch"), bool("proof")],
  "review.undoPlan": [str("project"), batchOk, bool("ok"), opt("why", oneOf("why", [...REVIEW_UNDO_WHY])), opt("files", fileNames("files", 50)), opt("count", whole("count")), opt("later", fileNames("later", 50)), opt("env", fileNames("env", 20)), opt("cannot", fileNames("cannot", 50)), opt("committed", bool("committed")),
    (m) => (m.ok === true ? (Array.isArray(m.files) && Number.isInteger(m.count) ? null : 'a plan that can be done names its "files" and "count"') : (m.why ? null : 'a plan that cannot be done says "why"'))],
  "review.undone": [str("project"), batchOk, bool("ok"), fileNames("reverted", 1000), opt("why", oneOf("why", [...REVIEW_UNDO_WHY])), opt("kept", fileNames("kept", 1000)), opt("saved", fileNames("saved", 1000)), opt("env", fileNames("env", 50)), opt("cannot", fileNames("cannot", 1000)), opt("committed", bool("committed")), opt("safety", cpOk("safety")),
    (m) => (m.ok === true || m.why ? null : 'a put back that did not happen says "why"')],
  "review.replay": [str("project"), str("batch"), replayOk],
  "review.recheck": [str("project"), str("batch"), str("by"), (m) => (Array.isArray(m.fixed) && m.fixed.length > 0 && m.fixed.every((n) => Number.isInteger(n) && (n as number) >= 0) ? null : '"fixed" must be a list of whole numbers from 0'), bool("closed")],
  "review.result": [str("project"), bool("ok"), num("usdEstimate"), opt("batch", str("batch")), opt("checksNote", (m) => (typeof m.checksNote === "string" ? null : '"checksNote" must be text')), opt("checksDetail", (m) => (typeof m.checksDetail === "string" ? null : '"checksDetail" must be text')), opt("note", str("note")), opt("ruleFiles", textList("ruleFiles")), opt("hidden", whole("hidden")), opt("untold", untoldOk), opt("replay", replayOk), opt("by", oneOf("by", [...DONE_SIGNAL_TOOLS])), opt("job", jobOk), opt("overlap", overlapOk), opt("waiting", whole("waiting")), reviewOk],
  // payments spec sections 2, 3 and 9 (runner/src/plan.ts); protocol/fixtures/plan-cases.jsonl is run by both suites.
  "plan.usage": [whole("used"), whole("limit"), day("resetsOn"), bool("everUsed")],
  "plan.limit": [oneOf("reason", [...PLAN_LIMITS]), opt("resetsOn", day("resetsOn")), opt("command", str("command")),
    (m) => (m.reason !== "fixes" || m.resetsOn !== undefined ? null : 'a fixes limit says when they come back in "resetsOn"')],
  "runner.hello": [str("runnerVersion"), str("sdk")],
  "tasks.list": [str("project"), list("tasks"), opt("sinceCheck", oneOf("sinceCheck", ["same", "changed"])), opt("reviews", reviewRowsOk), opt("lastWorking", (m) => { const w = m.lastWorking as Record<string, unknown>; return w && typeof w === "object" && typeof w.checkpoint === "string" && /^cp_/.test(w.checkpoint) && typeof w.at === "string" ? null : '"lastWorking" needs a checkpoint and when'; }), opt("saved", savedRowsOk), opt("caught", caughtOk), opt("asked", askedRowsOk)],
  "runner.pong": [opt("ping", str("ping"))],
  "settings.applied": [list("accepted"), list("refused")],
  // answers: the id of the command this state answers; refused: why that command could not do what it asked.
  "memory.state": [str("project"), bool("paused"), list("projectLines"), list("profileLines"), list("problems"), opt("answers", str("answers")), opt("refused", str("refused")),
    opt("start", (m) => { const st = m.start as Record<string, unknown> | null; return st && typeof st === "object" && typeof st.hook === "boolean" && typeof st.text === "string" && Array.isArray(st.lines) && st.lines.every((l) => { const o = l as Record<string, unknown>; return !!o && (START_KINDS as readonly unknown[]).includes(o.kind) && typeof o.text === "string" && typeof o.source === "string" && typeof o.date === "string" && (o.id === undefined || typeof o.id === "string"); })
      // M108 review: forms, what each tool set up is handed (its tool and exact text); absent from an older engine.
      && (st.forms === undefined || (Array.isArray(st.forms) && st.forms.every((f) => { const o = f as Record<string, unknown>; return !!o && (DONE_SIGNAL_TOOLS as readonly unknown[]).includes(o.tool) && typeof o.text === "string"; }))) ? null : '"start" must have hook, text and lines, and forms of a tool and its text'; })],
  "memory.saved": [str("project"), oneOf("scope", ["project", "profile"]), str("line"), str("text"), str("source")],
  "ship.status": [str("project"), oneOf("stage", ["checking_gates", "not_signed_in", "deploying", "checking_preview", "ready", "failed", "refused", "live", "rolled_back"]), str("detail"), needsOk],
  "doctor.report": [list("items")],
  "diagram.ready": [str("project"), bool("made")],
  "checkpoint.restored": [str("project"), str("checkpoint"), str("safety"), list("recovered"), list("largeLeftAlone"), list("leftAlone"), opt("yours", list("yours"))],
  "checkpoint.putBackDone": [str("project"), str("checkpoint"), bool("ok"), list("putBack"), list("skipped")],
  "metrics.summary": [bool("enabled"), obj("days"), obj("totals"), obj("rates")],
  "browser.status": [bool("installed"), bool("installing")],
  "browser.install": [oneOf("stage", ["downloading", "done", "failed", "cancelled"]), str("detail"), opt("percent", (m) => (typeof m.percent === "number" && m.percent >= 0 && m.percent <= 100 ? null : '"percent" must be a number from 0 to 100')), opt("mb", num("mb"))],
  "spending.state": [str("project"), num("limitUsd"), num("spentUsd"), num("minUsd"), num("maxUsd")],
  "spending.warn": [str("project"), (m) => ((SPEND_WARN_LEVELS as readonly unknown[]).includes(m.percent) ? null : `"percent" must be one of ${SPEND_WARN_LEVELS.join(", ")}`)],
  "bisect.progress": [str("project"), str("agent"), num("run"), num("maxRuns"), oneOf("what", ["now", "after", "before"])],
  "bisect.result": [str("project"), str("agent"), oneOf("outcome", ["found", "not_failing", "already_failing", "after_last_task", "outside_change", "unsure", "too_few", "cannot_check", "busy", "failed", "cancelled"]), num("runs"), num("maxRuns"),
    opt("undo", oneOf("undo", ["safe", "show_only"])), (m) => (m.outcome !== "found" || (typeof m.task === "object" && m.task !== null && typeof (m.task as Record<string, unknown>).checkpoint === "string") ? null : 'a found task needs "task" with its "checkpoint"')],
  "bisect.undone": [str("project"), str("checkpoint"), bool("ok"), list("reverted")],
  "secondlook.result": [str("req"), bool("ok"), list("items"), list("checked"), list("cantTell"), oneOf("search", [...LOOK_SEARCH]), num("searches"), num("usdEstimate"),
    (m) => (m.ok !== true || ["solid", "check", "cant_tell"].includes(m.verdict as string) ? null : 'an answer needs "verdict": solid, check or cant_tell'),
    (m) => (m.verdict === undefined || ["solid", "check", "cant_tell"].includes(m.verdict as string) ? null : '"verdict" must be solid, check or cant_tell'),
    (m) => ((m.items as unknown[]).every(lookItemOk) ? null : 'each item needs kind, claim, issue, verify and by, and a source only as a web address with a title'),
    (m) => ([...(m.checked as unknown[]), ...(m.cantTell as unknown[])].every((x) => typeof x === "string") ? null : '"checked" and "cantTell" must be lists of text')],
  "error.explained": [str("req"), bool("ok"), list("sentences"), (m) => (typeof m.excerpt === "string" && typeof m.evidence === "string" ? null : 'missing text fields "excerpt" and "evidence"'), num("usdEstimate")],
  "walk.lessons": [str("project"), list("lessons")],
  // link: the one web page the step is about, shown as an Open button and opened only on the person's press.
  "walk.step": [str("walk"), str("project"), str("lesson"), str("title"), num("index"), num("total"), oneOf("variant", ["main", "instead"]), str("say"), str("find"), bool("ask"), opt("link", str("link"))],
  "walk.ask": [str("walk"), num("index")],
  "walk.help": [str("walk"), str("say")],
  "walk.wait": [str("walk"), num("index"), str("say")],
  "walk.done": [str("walk"), str("project"), str("lesson"), str("title"), num("steps")],
  "walk.stopped": [str("walk"), str("reason")],
  "project.report": [str("project"), oneOf("origin", ["lovable", "bolt", "replit", "unknown"]), str("about"), str("stack"), bool("needsInstall"), list("missing"), num("missingCount"), list("notes")],
  "project.install": [str("project"), oneOf("stage", ["installing", "done", "failed", "cancelled"]), (m) => (typeof m.detail === "string" ? null : "missing text field \"detail\"")],
  "project.cloned": [str("url"), bool("ok"), str("detail")],
  "ship.card": [str("project"), str("url"), str("title"), str("image"), bool("withShot")],
  "receipt.visual": [str("agent"), str("project"), str("checkpoint"), bool("made"), (m) => (m.made !== true || (typeof m.image === "string" && m.image.length > 0) ? null : "a made picture needs \"image\""), opt("before", (m) => (typeof m.before === "string" && m.before.length > 0 ? null : '"before" must be a picture')), num("circles")],
  "problem.found": [str("project"), str("agent"), oneOf("verdict", ["passed", "passed_with_gaps", "failed", "nothing_to_check", "cancelled"]), needsOk, opt("note", str("note"))],
  "explain.ready": [str("agent"), str("checkpoint"), list("bullets"), num("usdEstimate"), opt("step", stepOk)],
  "teach.ready": [str("project"), str("checkpoint"), bool("made"), (m) => (m.made !== true || isPlace(m.target) ? null : "a made turn needs a \"target\" place")],
  "teach.result": [str("project"), str("checkpoint"), oneOf("verdict", ["passed", "passed_with_gaps", "failed", "nothing_to_check", "cancelled"]), bool("same")],
  "teach.step": [str("project"), str("checkpoint"), str("rung"), str("label"), oneOf("status", ["running", "passed", "failed", "skipped"]), (m) => (typeof m.detail === "string" ? null : "missing text field \"detail\""), needsOk],
  "explain.state": [str("project"), bool("enabled"), oneOf("mode", [...EXPLAIN_MODES])],
  "recap.ready": [str("project"), list("lines")],
  "watch.state": [str("project"), str("watch"), oneOf("kind", [...WATCH_KINDS]), opt("target", str("target")), str("schedule"), oneOf("state", [...WATCH_STATES]), str("since"), str("reason"), bool("checking"), list("history")],
  "watch.list": [str("project"), list("watches")],
  "watch.alert": [str("project"), str("watch"), oneOf("what", ["failing", "recovered"]), oneOf("kind", [...WATCH_KINDS]), opt("target", str("target")), str("reason"), str("since")],
  "watch.evidence": [str("project"), str("watch"), oneOf("kind", [...WATCH_KINDS]), opt("target", str("target")), str("text"), opt("stopped", bool("stopped"))],
  "where.ready": [str("project"), list("lines"), (m) => (typeof m.next === "object" && m.next !== null && !Array.isArray(m.next) && oneOfNext((m.next as Record<string, unknown>)) ? null : '"next" must say what to do next')],
  "memory.agents_ask": [str("project"), list("files")],
  "memory.agents_written": [str("project"), list("files")],
  "memory.refused": [str("project"), str("reason")],
  "memory.exported": [str("project"), str("text")],
  "memory.restored": [str("project"), num("added"), num("skipped"), num("forgotten"), num("refused"), opt("problem", str("problem"))],
  // M79: the weekly summary.
  "week.summary": [str("project"), weekOk],
  "ship.gates": [str("project"), bool("canShip"), list("gates"), list("blockedBy"), list("needsYou"), list("confirmed"), num("allowedCount"), opt("money", (m) => (moneyReportOk(m.money) ? null : '"money" must be the money and fines part: ids, files, lines, methods and paths only'))],
  "research.done": [str("agent"), str("title"), str("answer"), list("notes"), opt("file", str("file"))],
  "rescue.report": [str("agent"), str("summary"), list("works"), str("broken"), list("steps"), list("evidence"), num("estimateUsd")],
  "drive.paused": [str("agent"), oneOf("reason", ["files_changed", "editor", "terminal", "you"])],
  "loop.stuck": [str("agent"), num("index"), str("title"), obj("failure"), list("options"), opt("tries", (m) => (Number.isInteger(m.tries) && (m.tries as number) >= 1 ? null : '"tries" must be a whole number from 1')), opt("same", bool("same")), opt("rung", oneOf("rung", ["retry", "research", "lastWorking"]))],
  "plan.ready": [str("agent"), list("steps"), bool("truncated"), num("estimateUsd")],
  "drive.step": [str("agent"), num("index"), num("total"), str("title"), oneOf("status", ["started", "done", "not_done", "stopped", "over_budget"])],
  "drive.done": [str("agent"), str("status"), num("completed"), num("total"), num("usdEstimate")],
  "auth.status": [oneOf("method", ["api_key", "plan", "cloud", "managed", "none", "unknown"]), opt("tested", oneOf("tested", ["works", "refused", "no_connection", "unknown"]))],
  "checkpoint.created": [str("project"), str("agent"), str("checkpoint"), str("label"), num("files"), list("skipped"), practiceOk],
  "agent.state": [str("agent"), oneOf("state", ["idle", "listening", "thinking", "working", "checking", "needsYou", "done", "error"])],
  "agent.tool": [str("agent"), str("tool"), str("summary"), str("toolUseId"), bool("undoable")],
  "agent.file": [str("agent"), fileInProject("file"), oneOf("kind", FILE_KINDS)],
  "approval.request": [str("approval"), str("agent"), str("checkpoint"), str("toolUseId"), oneOf("risk", ["irreversible", "git", "outside_project", "install", "network", "settings", "house_rule", "scripts"]), str("title"), str("expiresAt"), opt("action", str("action")), opt("undoable", bool("undoable")), opt("check", bool("check")), opt("always", (m) => (typeof m.always === "string" && /^allow reading \S/.test(m.always) && Array.from(m.always).length <= 214 ? null : '"always" must be an "allow reading" house rule line')), opt("live", bool("live"))],
  "cost.update": [str("agent"), num("usdEstimate"), str("basis"), obj("tokens")],
  "receipt": [str("agent"), str("checkpoint"), list("changed"), num("commands"), list("notUndoable"), oneOf("proof", ["passed", "partial", "failed", "skipped"]), num("usdEstimate"), opt("fix", bool("fix")), opt("changedAt", place("changedAt")), opt("repeat", repeatOk), opt("said", str("said")), opt("asks", bool("asks")), opt("ended", oneOf("ended", ["done", "needs_you", "stopped", "failed"])), opt("endedWhy", oneOf("endedWhy", ["check_failed", "spending_limit", "daily_limit", "turns", "no_connection", "claude_busy", "error"])), opt("mode", oneOf("mode", ["drive", "rescue", "research", "ship"])), opt("claimedPassed", bool("claimedPassed")), opt("flags", (m) => (Array.isArray(m.flags) && m.flags.length > 0 && m.flags.length <= 2 && m.flags.every((f: unknown) => { const o = f as Record<string, unknown>; return !!o && typeof o === "object" && (o.kind === "not_asked" || o.kind === "said_other") && typeof o.say === "string" && o.say.length > 0 && Array.from(o.say).length <= 400; }) ? null : '"flags" must be one or two of not_asked and said_other, each with words')), opt("rechecked", (m) => (recheckedOk(m.rechecked) ? null : '"rechecked" must name the review and each problem with gone, still or unsure')), opt("notesStay", (m) => (Array.isArray(m.notesStay) && m.notesStay.length > 0 && m.notesStay.length <= 2 && m.notesStay.every((f: unknown) => f === "AGENTS.md" || f === "CLAUDE.md") ? null : '"notesStay" must name AGENTS.md or CLAUDE.md')), practiceOk],
  "protocol.error": [str("reason")],
  "proof.step": [str("agent"), str("rung"), str("label"), oneOf("status", ["running", "passed", "failed", "skipped"]), (m) => (typeof m.detail === "string" ? null : "missing text field \"detail\""), stepNeedsOk],
  "proof.result": [str("agent"), oneOf("verdict", ["passed", "passed_with_gaps", "failed", "nothing_to_check", "cancelled"]), list("steps"), stepsNeedsOk, num("tries"), opt("of", (m) => (Number.isInteger(m.of) && (m.of as number) >= 1 ? null : '"of" must be a whole number from 1')), opt("privateOpen", textList("privateOpen")), opt("reached", (m) => (Array.isArray(m.reached) && (m.reached as unknown[]).every((x) => !!x && typeof x === "object" && typeof (x as { route?: unknown }).route === "string" && ["opened", "broken", "needs_sign_in"].includes(String((x as { status?: unknown }).status))) ? null : '"reached" must be a list of { route, status }'))],
  "approval.resolved": [str("approval"), str("agent"), oneOf("outcome", ["allowed", "denied", "expired", "cancelled"]), opt("always", oneOf("always", ["saved", "notSaved"]))],
  "assist.prompt.delta": [str("req"), str("text")],
  "assist.prompt.done": [str("req"), str("text"), list("diff"), num("usdEstimate"), oneOf("handback", ["paste", "copy"])],
  "assist.point": [str("req"), num("step"), num("x"), num("y"), str("targetText"), num("confidence"), str("caption"), pointExtrasOk],
  "assist.error": [str("req"), str("reason")],
  "assist.labels": [str("req"), labelsOk, num("usdEstimate"), opt("guide", oneOf("guide", [...LABEL_GUIDES]))],
  "assist.problem": [str("req"), oneOf("mode", ["everyday", "recheck"]), bool("found"), num("steps"), num("usdEstimate"), opt("why", list("why")), opt("fixes", list("fixes")), opt("gone", oneOf("gone", ["yes", "looks", "no", "unsure"])), opt("problem", str("problem")), opt("code", str("code"))],
  // M87: Why is live broken?: each part is one of the four, with a known state and a reason that part can give.
  "usage.runway": [oneOf("state", [...RUNWAY_STATES]), oneOf("source", ["plan", "limit_hit"]), opt("usedPct", pctOk), opt("resetsAt", isoOk("resetsAt")), opt("window", oneOf("window", [...RUNWAY_WINDOWS])), opt("retryInS", (m) => (typeof m.retryInS === "number" && Number.isInteger(m.retryInS) && m.retryInS > 0 && m.retryInS <= 86_400 ? null : '"retryInS" must be whole seconds, at most a day')),
    opt("nextPct", (m) => (typeof m.nextPct === "number" && Number.isInteger(m.nextPct) && m.nextPct >= 0 && m.nextPct <= 100 ? null : '"nextPct" must be a whole number from 0 to 100')), opt("nextResetsAt", isoOk("nextResetsAt")), opt("nextWindow", oneOf("nextWindow", [...RUNWAY_WINDOWS])),
    (m) => { const n = ["nextPct", "nextResetsAt", "nextWindow"].filter((k) => m[k] !== undefined).length; return n === 0 || n === 3 ? null : "the next window carries its share, its reset and its name together"; },
    (m) => (Object.keys(m).every((k) => ["v", "id", "ts", "type", "state", "source", "usedPct", "resetsAt", "window", "retryInS", "nextPct", "nextResetsAt", "nextWindow"].includes(k)) ? null : "the runway carries numbers and times only")],
  // M95: kinds, sources and days only; never words, files or a score.
  "tutor.learned": [bool("on"), bool("paused"), (m) => (Array.isArray(m.signals) && m.signals.length <= MAX_LEARNED && m.signals.every(learnedSignalOk) ? null : '"signals" must be a list of kinds, sources and days'),
    (m) => (Object.keys(m).every((k) => ["v", "id", "ts", "type", "on", "paused", "signals"].includes(k)) ? null : "the tutor carries kinds, sources and days only")],
  "jobs.saved": [str("project"), (m) => (Array.isArray(m.jobs) && m.jobs.length <= 10 && m.jobs.every((j) => { const o = j as Record<string, unknown>; return !!o && typeof o === "object" && typeof o.id === "string" && /^sj_\d{1,12}$/.test(o.id) && (SAVED_JOB_KINDS as readonly string[]).includes(o.kind as string) && savedPromptOk(o) === null && isoOk("savedAt")(o) === null && (o.resetsAt === undefined || isoOk("resetsAt")(o) === null); }) ? null : '"jobs" must be at most 10 saved jobs')],
  "ship.whyLive": [str("project"), oneOf("stage", ["running", "done", "stopped"]), livePartsOk, opt("liveUrl", (m) => (typeof m.liveUrl === "string" && /^https:\/\//.test(m.liveUrl) ? null : '"liveUrl" must be an https address')), opt("reason", (m) => (m.reason === "not_set_up" ? null : '"reason" must be not_set_up'))],
  // M58 (UI 13): where the person's own Vercel sign in is. The page opens only an https page on vercel.com itself.
  "ship.signIn": [str("project"), oneOf("stage", ["opened", "done", "failed"]), opt("url", (m) => (typeof m.url === "string" && /^https:\/\/vercel\.com\//.test(m.url) && m.url.length <= 500 ? null : '"url" must be a page on https://vercel.com')), opt("reason", str("reason")), opt("lesson", bool("lesson"))],
  // M75: the done signal per tool, the cost pause (no amount), and the sign in handover.
  "donesignal.state": [str("project"), (m) => (Array.isArray(m.tools) && m.tools.every((t) => { const o = t as Record<string, unknown>; return !!o && typeof o === "object" && (DONE_SIGNAL_TOOLS as readonly unknown[]).includes(o.tool) && (o.hook === undefined || (HOOK_KINDS as readonly unknown[]).includes(o.hook)) && typeof o.on === "boolean" && typeof o.file === "string" && typeof o.adds === "string" && typeof o.creates === "boolean"; }) ? null : '"tools" must list each tool with on, file, adds and creates'), opt("problem", str("problem"))],
  // M77: the saved copy names its project, checkpoint and the short command (never over 80 characters); the waiting mark
  // names its project, and its message is Claude Code's own short notification (never over 120 characters).
  "guard.saved": [str("project"), str("checkpoint"), (m) => (typeof m.command === "string" && m.command.length > 0 && Array.from(m.command).length <= 80 ? null : '"command" must be a short text, at most 80 characters')],
  "guard.asked": [str("project"), (m) => (typeof m.command === "string" && m.command.length > 0 && Array.from(m.command).length <= 80 ? null : '"command" must be a short text, at most 80 characters'), (m) => (typeof m.reason === "string" && m.reason.length > 0 && Array.from(m.reason).length <= 300 ? null : '"reason" must be text, at most 300 characters'), (m) => (loginOk(m as Record<string, unknown>) ? null : '"kind" login must come with "outcome": asked, ran or blocked, and "tool" must be one of the AI tools')],
  "hook.busy": [str("project"), bool("busy")],
  // M114: an ask of the person's own AI tool, for its card in the notch, and how it ended.
  "toolask.request": [str("project"), oneOf("tool", [...TOOL_ASK_TOOLS]), oneOf("kind", [...TOOL_ASK_KINDS]), toolAskOk],
  "tool.where": [str("project"), oneOf("tool", [...DONE_SIGNAL_TOOLS]), (m) => (typeof m.app === "string" && m.app.trim().length > 0 && Array.from(m.app).length <= 80 ? null : '"app" must be an app\'s name, at most 80 characters'), bool("tab")],
  "tool.jumped": [str("project"), oneOf("tool", [...DONE_SIGNAL_TOOLS]), bool("ok"), opt("app", str("app")), opt("why", oneOf("why", [...JUMP_WHY]))],
  "donesignal.anyLine": [str("project"), (m) => (typeof m.line === "string" && m.line.startsWith("/usr/bin/touch -- '") && !m.line.includes("\n") ? null : '"line" must be the touch line')],
  "toolask.resolved": [(m) => (typeof m.ask === "string" && ASK_ID.test(m.ask) ? null : '"ask" must be the id of an ask'), oneOf("outcome", [...TOOL_ASK_OUTCOMES])],
  // M113: names, counts and short commands only (feedOk).
  "feed.update": [(m) => feedOk(m.sessions)],
  "hook.waiting": [str("project"), bool("waiting"), opt("message", (m) => (typeof m.message === "string" && Array.from(m.message).length <= 120 ? null : '"message" must be text, at most 120 characters')), opt("tool", oneOf("tool", [...DONE_SIGNAL_TOOLS])),
    // M105: another tool's waiting signal carries no words.
    (m) => (m.tool !== undefined && m.tool !== "claude" && m.message !== undefined ? 'another tool\'s waiting signal has no "message"' : null)],
  "cost.pause": [str("agent"), str("project"), (m) => (Object.keys(m).some((k) => /usd|cost|amount|spent|limit/i.test(k)) ? "the cost pause carries no amount" : null)],
  "cost.resolved": [str("agent"), oneOf("choice", [...COST_CHOICES])],
  "proof.signIn": [str("agent"), oneOf("stage", [...SIGN_IN_STAGES]), opt("percent", (m) => (typeof m.percent === "number" && m.percent >= 0 && m.percent <= 100 ? null : '"percent" must be a number from 0 to 100')), opt("reason", str("reason"))],
  // M58 (feature 9): the key practice's step. A refusal says why; a fix names its safety copy and what it changed.
  "practice.key": [str("project"), oneOf("step", ["wrote", "fixed", "refused"]), opt("written", bool("written")), opt("checkpoint", str("checkpoint")), opt("changed", filesListOk("changed")), opt("clean", bool("clean")), opt("reason", str("reason")),
    (m) => (m.step === "refused" && !(typeof m.reason === "string" && m.reason) ? 'a refusal says why in "reason"' : null), (m) => (m.step === "fixed" && (typeof m.checkpoint !== "string" || !m.checkpoint || typeof m.clean !== "boolean") ? 'a fix names its "checkpoint" and says "clean"' : null)],
};

function parseWith<T>(line: string, table: Record<string, Check[]>): Parsed<T> {
  let m: unknown;
  try { m = JSON.parse(line); } catch { return { ok: false, error: "not JSON" }; }
  if (typeof m !== "object" || m === null || Array.isArray(m)) return { ok: false, error: "a message must be a JSON object" };
  const o = m as Record<string, unknown>;
  if (o.v !== PROTOCOL_VERSION) return { ok: false, error: `unsupported protocol version ${String(o.v)}; this runner speaks version ${PROTOCOL_VERSION}` };
  if (typeof o.id !== "string" || o.id.length === 0) return { ok: false, error: "missing id" };
  if (typeof o.type !== "string") return { ok: false, error: "missing type" };
  // Own names only: "constructor", "toString" and "__proto__" are on every object and are not message types.
  const checks = Object.hasOwn(table, o.type) ? table[o.type] : undefined;
  if (!checks) return { ok: false, error: `unknown type "${o.type}"` };
  for (const c of checks) {
    const e = c(o);
    if (e) return { ok: false, error: `${o.type}: ${e}` };
  }
  return { ok: true, msg: o as unknown as T };
}

// Commands only the shell takes (it does the work, then sends the engine an ordinary command). The engine's parseCommand
// does not know them.
const requestOk: Check = (m) => (typeof m.request === "string" && m.request.trim().length > 0 && Array.from(m.request).length <= MAX_REQUEST_CHARS ? null : `"request" must be words, at most ${MAX_REQUEST_CHARS} characters`);
const SHELL_COMMANDS: Record<string, Check[]> = {
  "project.new": [oneOf("kind", [...NEW_FOLDER_KINDS]), requestOk, str("agent"), str("model"), num("budgetUsd"), opt("offTheRecord", bool("offTheRecord")),
    (m) => (m.project === undefined ? null : 'a new folder is made by the shell, so the command names no "project"')],
};

// Every command type the engine takes, as its checks know them (runner/test/plan.test.ts walks them: each is in exactly one
// of plan.ts's lists, so a new one cannot be added without deciding whether the plan gates it).
export const COMMAND_TYPES: readonly string[] = Object.freeze(Object.keys(COMMANDS));
export const parseCommand = (line: string): Parsed<Command> => parseWith<Command>(line, COMMANDS);
export const parseShellCommand = (line: string): Parsed<ShellCommand> => parseWith<ShellCommand>(line, SHELL_COMMANDS);
export const parseEvent = (line: string): Parsed<Event> => parseWith<Event>(line, EVENTS);
// Half an emoji is not valid text and the app refuses it, so any stray half is replaced before a message is sent.
export const serialize = (msg: Command | Event): string => JSON.stringify(msg, (_k, v) => (typeof v === "string" ? v.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "\ufffd") : v));
