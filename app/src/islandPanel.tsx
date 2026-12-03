// The panel under the notch (islandPanel.ts and notchMinimal.ts decide what is in it). It hangs from the notch like the notch
// grown down. M96 (the founder, 15 Nov 2026, on the M93 hover: "just see how HeyClicky does it", and "yeah" to the mock):
// pointing grows ONE row out of the notch, about 330 wide: Flowflow's live face, a lowercase "hey <first name>", and one
// glowing pill with the action's own words. A click on the face or the hello opens the small chat out of the notch
// (main.rs island_chat, never with the keyboard). What follows is the M93 history this replaces. M93 (the founder, 14 Nov 2026, on the M84 panel: "it's too much for just a notch. It just needs to be like
// 'Hey Rishabh' and some CTA"): resting the pointer opens two rows, Flowflow's live face beside "Hey <first name>" with at
// most one short line under it, then ONE action that fits the moment and a quiet Open Home. The AI tools, the latest
// review, the usage ring, the key to press, Settings and the practice offer live in Home. Opened by itself (a question, a
// result), it shows only that card, as before.
// Every button only opens Home at a place (main.rs island_go, never with the keyboard), so approvals, snapshots and receipts
// work there as always. Stop is the only press that acts here by itself (it stops); a question is answered here only as
// M23 allows. It never takes the keyboard (the island is a borderless panel). Its height is measured (island.tsx); the
// quick and job layouts are fixed (LAYOUT_H).
import { PanelGlass, useBoxIn } from "./fx/panelGlass.tsx";
import { forwardRef, useEffect, useRef, useState } from "react";
import { FlowMini } from "./flowflowMini.tsx";
import type { IslandLineKind } from "./home.ts";
import { ARM_MS, answerHere, armed, cardReady, islandJobs, panelNote, panelView, PANEL_DO, type JobCard } from "./islandPanel.ts";
import { keycaps, keyHint, keysFrom, keysNow, setKeysNow } from "./keys.ts";
import { answerApproval, answerToolAsk, jumpTo, stopAgent } from "./commands.ts";
import { whereFor } from "./goTo.ts";
import type { Model } from "./model.ts";
import { S } from "./strings.ts";
import { invoke } from "./tauri.ts";
import { useSetting } from "./settingsStore.ts";
import { homeStatus, notchStatusLine } from "./homeHero.ts";
import { panelLayout } from "./notchQuick.ts";
import { hoverAction, hoverGreetingAt, hoverHeadline, hoverHint, hoverJob, hoverLine, hoverPill, hoverProjectHint, rowPressOpens } from "./notchMinimal.ts";
import { useGroups } from "./groups.ts";
import { Button } from "./ui/parts.tsx";
import { Icon } from "./icons.tsx";
import { useDragOut } from "./tuck.ts";
import { characterName } from "./companion.ts";
import { NotchFeed, feedGo, feedHasBlock, useJumpSaid } from "./notchFeed.tsx";
import { feedBlocks } from "./notchFeed.ts";
import { askKey, NotchAsks, type AskChoice } from "./notchAsk.tsx";
import { waitingAsks } from "./notchAsk.ts";

/** `brief` (M26): the panel opened by itself (a question, or a result that matters), so it shows only that; the pointer
 *  opens the whole panel. `unseen` (M46): results finished while Home was closed, said on the hover panel's top line only
 *  (the bare notch shows nothing at rest). `review` (M52): changes another AI tool made wait to be reviewed, said on the
 *  same line, as quietly. */
type Props = { m: Model; line: string; shown: boolean; brief?: boolean; unseen?: number; review?: boolean;
  /** M57 feature 5: the changes waiting carry the instant key warning. Said on the same quiet line instead, never as an alert. */
  reviewKey?: boolean;
  /** M68: the hello (notchHello.ts helloLine): while it shows, the panel is the Visor and that one line, nothing else. */
  hello?: { greet: string; fact: string | null; say: string } | null;
  /** M69: Keep on the mini receipt: the result it was pressed on (island.tsx folds the panel back and keeps it folded). */
  kept?: string | null; onKeep?: (key: string) => void;
  /** What `line` is about (home.ts islandLineKind), so the hover never reads it by its words. */
  lineKind?: IslandLineKind | null;
  /** M114 review: a press on a tool ask's card, so the page drops the card at once (ui.toolAskAnswered); the engine says
   *  toolask.resolved too, even when it cannot honour the press, so no card hangs. */
  onAsked?: (ask: string) => void };

void invoke("key_map").then((v) => setKeysNow(keysFrom(v))).catch(() => {});

export const IslandPanel = forwardRef<HTMLDivElement, Props>(function IslandPanel({ m, line, shown, brief, unseen = 0, review = false, reviewKey = false, hello = null, kept = null, onKeep, lineKind = null, onAsked }, ref) {
  // What the panel shows and its size (M19, Look and feel): the work and its results, usual or compact.
  const showWork = useSetting("panel.showWork") !== false;
  // M70: the small panel's buttons (panel.showButtons). Read every render: a hook is never skipped. M93: off, the action is
  // Open Home (Stop still shows while a job works).
  const showButtons = useSetting("panel.showButtons") !== false;
  // M93 (the founder: "Hey Rishabh"): the first word of the typed name, or Hey there. Never the Mac account's name (F28).
  // M142: by the time of day ("good evening, rishabh"), read when the panel draws.
  const greet = hoverGreetingAt(useSetting("you.name"), (useSetting("notch.greet") as string) || undefined, Date.now());
  const groups = useGroups();
  const compact = useSetting("panel.size") === "compact";
  const jobs = showWork || brief ? islandJobs(m) : [];
  const tab = shown ? 0 : -1;
  const note = panelNote(line, jobs);
  // M23: when each card was first seen with the panel open; a question's buttons wait ARM_MS from then (M46: in a panel
  // that opened by itself, every card does, cardReady).
  const seen = useRef(new Map<string, number>());
  const [now, setNow] = useState(() => Date.now());
  // M114: the asks of the person's own AI tools wait their ARM_MS from first sight too.
  const asks = waitingAsks(m, now);
  const keys = [...jobs.map((j) => j.key), ...asks.map(askKey)].join(" ");
  useEffect(() => {
    if (!shown) { seen.current.clear(); return; }
    const t = Date.now();
    for (const k of keys.split(" ").filter(Boolean)) if (!seen.current.has(k)) seen.current.set(k, t);
    setNow(t);
    if (!keys) return;
    const id = setTimeout(() => setNow(Date.now()), ARM_MS + 20);
    return () => clearTimeout(id);
  }, [shown, keys]);
  // M46: opened by itself, the whole panel ignores every click for its first ARM_MS (Look first, a result's buttons, Allow
  // and Don't allow alike), and keeps that moment if the pointer then rests on it. Opened by the pointer, it is ready at once.
  const openedAt = useRef<number | null>(null);
  if (!shown) openedAt.current = null;
  else if (brief && openedAt.current === null) openedAt.current = Date.now();
  const selfOpened = openedAt.current;
  useEffect(() => {
    if (selfOpened === null) return;
    const id = setTimeout(() => setNow(Date.now()), Math.max(0, selfOpened + ARM_MS + 20 - Date.now()));
    return () => clearTimeout(id);
  }, [selfOpened]);
  const ready = () => openedAt.current === null || armed(openedAt.current, Date.now());
  const cardOk = (key: string, at: number) => cardReady(openedAt.current, seen.current.get(key) ?? null, at);
  const click = (key: string, f: () => void) => () => { if (!ready() || !cardOk(key, Date.now())) return; f(); };
  const answer = (j: JobCard, allow: boolean) => {
    if (!ready() || !j.approval || !armed(seen.current.get(j.key) ?? null, Date.now())) return;
    void invoke("send_command", { cmd: answerApproval(j.approval, allow) }).catch(() => {});
  };
  // The one live thing, and the project's true line when nothing is (homeHero.ts: the same status as Home's headline).
  const project = m.task?.project ?? m.folder ?? "";
  const view = panelView(m, jobs, { note, status: notchStatusLine(homeStatus(m, project, now), project), kept });
  // M93: the layout, the one short line (only when it matters) and the one action. A key written in the changes waiting
  // comes first (M57), the job at work by its name, new results finished while Home was closed (M46).
  const layout = panelLayout(view);
  const full = layout === "quick" || layout === "job";
  const hline = hoverLine(m, now, { note, noteKind: note ? lineKind : null, job: view.kind === "job" ? view.job.title : null, reviewKey, unseen });
  // Feel round 2: the row says the news when there is some, the greeting only when there is none (notchMinimal.ts).
  // M142 (the founder: "something relevant to the project should come"): a task at work leads with its step and project
  // ("Fixing in ledgerline") and its own words under it; with nothing new, the line under the greeting is the project's
  // own status, and the key for being stuck only with no project.
  const job = view.kind === "job" ? hoverJob(m, view.job.title) : null;
  const head = job ? { words: job.head, news: true } : hoverHeadline(m, greet, hline, now);
  // The key as its caps ("⌃⌥⌘F"), short enough for one quiet line.
  const stuckKey = keycaps(keysNow().using.problem).join("");
  const ownHint = (useSetting("notch.hint") as string) || undefined;
  const projectHint = !head.news && !ownHint ? hoverProjectHint(m, Date.now()) : null;
  const hint = job ? job.hint : projectHint ?? hoverHint(head, hline?.words ?? null, stuckKey ? `${S.look.barKey.before} ${stuckKey} ${S.look.barKey.after}` : "", ownHint);
  const notchPill = useSetting("notch.pill") as string;
  const action = hoverAction(m, now, { layout: layout === "job" ? "job" : "quick", on: groups.on, buttons: showButtons }, notchPill ? { label: notchPill } : undefined);
  const stopSay = `${S.stop}. ${keyHint("stop", S.look.stopKeys)}`;
  const questions = jobs.filter((j) => j.approval);
  // M114: a press on a tool ask's card, only once it is armed (as Allow and Don't allow below).
  const askArmed = (key: string) => armed(seen.current.get(key) ?? null, now);
  const askPress = (key: string) => ready() && armed(seen.current.get(key) ?? null, Date.now());
  const toolAnswer = (ask: string, choice: AskChoice, picks?: number[][]) => { void invoke("send_command", { cmd: answerToolAsk(ask, choice, picks) }).catch(() => {}); onAsked?.(ask); };
  const list = (questions.length > 0 || asks.length > 0) && <ul className="ip-jobs" aria-label={S.panel.jobs}>
      {questions.map((j) => (
        <li key={j.key}>
          <div className="ip-job ip-ask" data-tone={j.tone} data-armed={armed(seen.current.get(j.key) ?? null, now) ? "yes" : undefined}>
            <span className="ip-dot" data-tone={j.tone} aria-hidden="true" />
            <span className="ip-text"><b>{j.title}</b><span>{j.code ? <code>{j.sub}</code> : j.sub}</span></span>
            <span className="ip-answer">
              {j.here ?? answerHere(j.risk ?? "") ? <>
                <Button size="sm" className="ip-no" tabIndex={tab} label={`${S.dontAllow}: ${j.title}`} onClick={() => answer(j, false)}>{S.dontAllow}</Button>
                <Button size="sm" className="ip-yes" tabIndex={tab} label={`${S.allow}: ${j.title}`} onClick={() => answer(j, true)}>{S.allow}</Button>
              </> : <Button size="sm" className="ip-yes" tabIndex={tab} onClick={click(j.key, () => void invoke("island_click").catch(() => {}))}>{S.panel.lookFirst}</Button>}
            </span>
          </div>
        </li>
      ))}
      {/* M114: the person's own AI tool's ask (notchAsk.tsx), after Squibby's own questions. */}
      <NotchAsks asks={asks} tabIndex={tab} armedNow={askArmed} canPress={askPress} onAnswer={toolAnswer} whereOf={(a) => whereFor(m, a.project, a.tool)} onJump={(a) => { void invoke("send_command", { cmd: jumpTo(a.project, a.tool) }).catch(() => {}); }} />
    </ul>;
  const live = view.kind === "questions" ? list
    : view.kind === "result" ? (
      // M69 (spec 3.13): a mini receipt. A small tick or dot for the verdict (M70 step 4: no character), the fix in its own
      // words, how it was proven, the after picture, then Keep (folds the panel back), Undo (asked in Home) and See proof.
      // No key hints (rule 9). Round 2: Undo and See proof open Home as every other press here does (island_go), never with
      // the keyboard (rule 9).
      <div className="ip-result ip-receipt" data-tone={view.job.tone} data-armed={cardOk(view.job.key, now) ? "yes" : undefined} role="group" aria-label={view.verdict.say}>
        <div className="ip-receipt-head">
          <span className="ip-dot" data-tone={view.job.tone} aria-hidden="true">{view.verdict.proven && <Icon name="tick" size={10} />}</span>
          <span className="ip-text"><b>{view.mini.title || view.job.title}</b><span>{view.mini.line}</span></span>
          {view.mini.thumb && <img className="ip-thumb" src={view.mini.thumb} alt={S.fixRun.thumb} />}
        </div>
        <div className="ip-actions">
          {view.mini.keep && <Button kind="primary" size="sm" tabIndex={tab} label={S.fixRun.keepLabel} onClick={click(view.job.key, () => onKeep?.(view.job.key))}>{S.fixRun.keep}</Button>}
          {view.canUndo && <Button size="sm" tabIndex={tab} onClick={click(view.job.key, () => void invoke("island_go", { then: PANEL_DO.undo }).catch(() => {}))} label={S.home.undoFix}>{S.resultChips.undo}</Button>}
          <Button kind="quiet" size="sm" tabIndex={tab} onClick={click(view.job.key, () => void invoke("island_go").catch(() => {}))}>{S.home.seeProof}</Button>
        </div>
      </div>
    )
    : null;
  // M96: the pill's words and its dot (notchMinimal.ts hoverPill).
  const pill = hoverPill(action, m, notchPill || undefined);
  // M143: the pill in WebKit glass (not Stop, the safety action, which keeps its own quiet fill), placed once laid out.
  const pillRef = useRef<HTMLButtonElement>(null);
  const glassOn = action.id !== "stop";
  const pillBox = useBoxIn(pillRef, `${pill.words}|${shown}`);
  // M96: the face or the hello opens the small chat out of the notch (the shell opens Home as before with island.smallChat
  // off). QA1: that click is the person choosing Squibby, so the shell gives the chat the keys as it opens
  // (island.rs click_takes_keys); pointing alone never does (rule 9).
  // M111: tucked into the notch, the face can be dragged out onto the screen (a click still opens the chat).
  const tucked = useSetting("character.lives") === "notch";
  const out = useDragOut(tucked);
  // Round 1 (the founder: "I don't want the Flowflow symbol to be on there"): the face only while Flowflow lives in the
  // notch, as the handle to drag it out, and hidden the moment it is pulled out; otherwise the hello alone. Round 2: the
  // button keeps the drag (useDragOut captures on it), and the face inside it only hides (data-out, notch.css), so the
  // let go is never lost.
  const who = characterName(useSetting("character.name"));
  // QA1: with news in the row (a result, a review, Claude waiting), its headline and the line under it open Home on that
  // news, as a click on the notch's own row does (it opened the small chat instead, and the line did nothing).
  const opensHome = rowPressOpens(head) === "home";
  const openChat = () => { if (out.swallowed()) return; if (opensHome) { if (ready()) void invoke("island_click").catch(() => {}); return; } if (ready()) void invoke("island_chat").catch(() => {}); };
  // Every press but Stop opens Home at a place (island_go); Stop stops, as Home's own Stop does.
  const act = () => {
    if (!ready()) return;
    if (action.go === null) { void invoke("send_command", { cmd: stopAgent() }).catch(() => {}); return; }
    void invoke("island_go", action.go).catch(() => {});
  };
  // Round 2: a question or a result is drawn whenever the panel holds one, brief or not; brief with nothing left to show
  // (answered while the pointer rests) falls back to the row, never an empty panel.
  const hasLive = view.kind === "questions" || view.kind === "result";
  const briefNow = !!brief && hasLive;
  // M113: the live feed under the row, while the panel shows the row alone (never over a question or a result, so the panel
  // stays inside the notch's room). The panel's height then follows its words (notch.css data-feed).
  const feedOn = useSetting("notch.liveFeed") !== false;
  const feed = feedOn && !briefNow && !hello && full && !hasLive && feedBlocks(m.feed).length > 0;
  // M115 review: a Go to that did not go (often Answer in the tool from a card, which is gone by then) says so here, unless
  // the feed draws that tool's block, which says it under the block (notchFeed.tsx).
  const jumped = useJumpSaid(m);
  const jumpOut = jumped && !(feed && feedHasBlock(m, jumped.project, jumped.tool)) ? <p className="lf-said ip-jump-said" role="status">{jumped.text}</p> : null;
  return (
    <div className="island-panel" ref={ref} data-layout={!briefNow && !hello && full ? layout : undefined} data-feed={feed ? "" : undefined} data-shown={shown ? "yes" : undefined} data-size={compact ? "compact" : undefined} data-brief={briefNow ? "yes" : undefined} data-armed={ready() ? "yes" : undefined} aria-hidden={!shown} role="group" aria-label={S.panel.label}>
      {hello ? <div className="ip-hello" role="status" aria-label={hello.say}>
        {/* Round 2: the face only while Flowflow lives in the notch, as on the hover row; on an edge the line alone. */}
        {tucked && <FlowMini className="ip-agent" state="idle" still={!shown} />}
        <p className="ip-hello-line" aria-hidden="true"><b>{hello.greet}</b>{hello.fact && <span>{hello.fact}</span>}</p>
      </div> : briefNow ? (
        // Opened by itself, only a question or a result that matters (island.tsx); never the greeting or a button.
        <>{live}{jumpOut}</>
      ) : <>
      {/* M96: one row out of the notch. The face and the hello are one button that opens the small chat; the one pill does
          the moment's one action. The line M93 drew (hoverLine) is what VoiceOver hears and the pill's tooltip, never a row. */}
      <div className="nb-row" role="group" aria-label={S.m93.say(greet, hline?.words ?? null)} data-news={opensHome ? "" : undefined}>
        <button className="nb-hi" type="button" tabIndex={tab} aria-label={opensHome ? `${head.words}. ${S.m93.openHome}` : S.m96.openChat(greet)} onClick={openChat} data-tucked={tucked ? "" : undefined} data-out={out.dragging ? "" : undefined} title={tucked ? S.m111.tucked(who) : undefined}
          onPointerDown={out.onPointerDown} onPointerMove={out.onPointerMove} onPointerUp={out.onPointerUp} onPointerCancel={out.onPointerCancel} onLostPointerCapture={out.onLostPointerCapture}>
          {tucked && <FlowMini className="ip-face nb-face" state={m.character} still={!shown} />}
          {head.tone && <span className="nb-tone" data-tone={head.tone} aria-hidden="true"><Icon name={head.tone === "ok" ? "tick" : "cross"} size={10} /></span>}
          <span className="nb-greet" title={head.words} data-news={head.news ? "" : undefined}>{head.words}</span>
        </button>
        {/* Feel round 3 (the founder's HeyClicky reference, 18 Nov 2026): under the headline one quiet hint line (the news's
            own line, or the key for being stuck), and the pill with a small round Open Home beside it. */}
        {/* QA1: with news, the headline's button covers this quiet line too (notch.css .nb-row[data-news]), so a click on it
            does what a click on the headline does. */}
        {hint && <p className="nb-hint" aria-hidden="true">{hint}</p>}
        {/* Feel round 1: with the question's own card under the row (its Allow and Don't allow), the pill does not offer a
            second way to answer the same thing. */}
        {!(hasLive && view.kind === "questions" && action.id === "answer") && <button className="nb-pill" ref={pillRef} type="button" tabIndex={tab} data-act={action.id} data-glass={glassOn ? "" : undefined} aria-label={action.id === "stop" ? stopSay : pill.dot ? `${pill.words}. ${S.m96.waits}` : undefined} title={action.id === "stop" ? keyHint("stop", S.look.stopKeys) : hline?.words ?? undefined} onClick={act}>
          {/* M143: the pill's face is WebKit glass (fx/panelGlass.tsx), bending the panel's own backdrop under it. */}
          {glassOn && <PanelGlass box={pillBox} r={14} />}
          {pill.dot && <span className="nb-dot" aria-hidden="true" />}<span className="nb-pill-words">{pill.words}</span>
        </button>}
        {action.id !== "home" && <button className="nb-open" type="button" tabIndex={tab} aria-label={S.m93.openHome} title={S.m93.openHome} onClick={() => { if (ready()) void invoke("island_go").catch(() => {}); }}><Icon name="expand" size={13} /></button>}
      </div>
      {/* Round 2: a question or a result in the panel stays pressable here too, under the row. */}
      {hasLive && live}
      {jumpOut}
      {/* M113: what the person's own AI tools are doing, newest first; a press opens the review in Home. */}
      {feed && <NotchFeed m={m} project={project} where="notch" tabIndex={tab} onOpen={(key) => { if (ready()) void invoke("island_go", { then: feedGo(key) }).catch(() => {}); }} />}
      </>}
    </div>
  );
});
