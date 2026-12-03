import { Fragment, StrictMode, useCallback, useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { DitherBg, MovingLight, ReceiptSlip } from "./fx/lazy.tsx";
import { slipLines } from "./fx/slipLines.ts";
import { TeamPart } from "./teamPanel.tsx";
import { AskedList } from "./askedView.tsx";
import { createRoot } from "react-dom/client";
import { EMPTY_LINE, liveLine, type LiveLine } from "./a11y.ts";
import { ConfirmStep } from "./confirm.tsx";
import { NotesBackupRows, StartBlockPart } from "./memoryStart.tsx";
import { SharedFilesRow } from "./sharedFilesRow.tsx";
import { focusBack, focusIfLost, keepFocus, takeIfLost } from "./focus.ts";
import { allScreensOn, voiceHint as talkKeysLine } from "./settings.ts";
import { layoutDiagram } from "./layout.ts";
import { labelAsk, labelledLine } from "./labelReveal.ts";
import { answered, asksWorked, atLimit, clicked, judged, nextQuestion, settlesBeforeLook, waitsForPage } from "./anywhere.ts";
import { EVERYDAY_ASK, checkQuestion, everydayGoal, everydayStepsAsk, frontOf, heroRoute, mainAction, nextLookMode, whyShown } from "./everyday.ts";
import { answerPlayer, flightFor, lineMs, planSteps, sequenceOver, stepsLine, stillWanted, targetsOf, type Step } from "./sequence.ts";
import { alsoSayLines, askedByVoice, followVoiceShowMe, lineByVoice, lineFor, newReply, repliesIn, repliesOn, speakWhen, speechOn, spokenNote, voiceShowMe, wordsToSay, type AskKind, type VoiceQuestion } from "./speech.ts";
import { guessWords } from "./pointer.ts";
import { noteSpeed, spokenSpeed, voiceSettingsFrom } from "./voicesettings.ts";
import { reviewDismiss, reviewFix, reviewNow } from "./commands.ts";
import { AGENT, SETTINGS_LESSON_ID, undoPutBack, releaseAgent, watchAdd, watchCheck, watchFix, watchList, watchPause, watchRemove, whereWasI, fixWatch, checkBrowser, getBrowser, NO_PROJECT, metricsNote, walkActed, walkAnswer, walkList, walkSkip, walkStart, walkStop, shipSignInStop, shipWhyLive, fixFound, VERCEL_LESSON_ID, askDiagram, inspectProject, installPackages, findProblem, shipLive, shipPreview, shipRollback, answerAgents, askRecap, editLine, eraseMemory, exportMemory, restoreMemory, forgetLine, listMemory, checkShip, answerApproval, approvePlan, askResearch, chooseLoop, diagnose, pauseDrive, resumeDrive, listTasks, planDrive, startTask, stopAgent, undo, followUp, retryTask, pointChange, tryNextOne, checkMyChange, findBreakingTask, undoOneTask, fixError, warmEngine, checkMac , newFolderTask} from "./commands.ts";
// M58 area A: the fixed ladder, Last working and save marks, the sign in turn.
import { markSave } from "./commands.ts";
import { addMemory } from "./commands.ts";
import { MoneyFinesPart } from "./moneyFines.tsx";
import { backPlanStep, fixLadder, optionWords, stuckRung, tryCounter } from "./fixLadder.ts";
import { lastWorkingTime, signInTurn, undoLimitsLine } from "./savePoints.ts";
import { SaveMarksActions, SaveMarksLine } from "./savePointsRow.tsx";
import { askedNoticeOf, askedNoticeParts, browserView, confirmable, shipWords, phWords, blockedNote, characterWords, savedWords, pausedWords, driveWords, historyWords, historyFacts, isFixing, triesNote, notDoneReason, notDoneLine, plainPath, stateLabel, pointsOnScreen, pointsOnFound, activityNow, canFollowUp, canRetry, stuckWords, stuckHelpWords, planCutWords, canOfferTurn, receiptHeading, receiptUndone, receiptVerdict, receiptSaid, cardWorking, teachActions, teachLines, bisectLines, canBisect, ehLines, slLines, slSources, releasable, foundHandsOver, awayFolder, folderName, lessonWordsOnly, undoBusy, undoSettled, UNDO_DONE_MS } from "./model.ts";
import { invoke, listen } from "./tauri.ts";
import type { Explain, HistoryItem, Model, MemoryLine, Practice, Problem, UndoState } from "./model.ts";
import { FIRST_PRACTICE, NO_RECORD, backTo, canStart, copyOf, lessonsShown, listRows, markFor, needsMacCheck, nextPractice, nodeMissing, practiceWithoutNode, pointFixRoute, practiceNotes, practiceOf, recordFrom, reviewFixRoute, resumeOnOpen, startOrOpen, workingOn, type PracticeRecord } from "./practice.ts";
import { PracticeList, PracticePanel } from "./practicePanel.tsx";
import { Onboarding } from "./onboarding.tsx";
import { afterInstallFailed, autoCheckDue, found, installAllowed, isBusy, quietInstallOk, readyVersion, updateLine, updatedWords } from "./updates.ts";
import { useModel } from "./useModel.ts";
import { PH_KEYS_MS, acceptHint, armedFor, canPick, choicesFrom, chordLabel, explainBoxHint, keyHint, keyProblem, keysFrom, keysIn, setKeysNow, type Choices, type Job, type Keys } from "./keys.ts";
import { useKeys } from "./useKeys.ts";
import { followLessMotion, reducedMotion } from "./motion.ts";
import { HomeStage, useHomeStage } from "./homeStage.tsx";
import { CountUp, useHomeMotion } from "./smoothMotion.ts";
import { JobLive } from "./jobLive.tsx";
import { failCopy, failedStep, proofSentence, proofTicks, replayRows, runList } from "./runList.ts";
import { FailLead, ProofTicks, Replay, RunRows } from "./runListView.tsx";
import { RecheckList } from "./recheckList.tsx";
import { stillOf } from "./fixRecheck.ts";
import { feedPress, feedProjectName } from "./notchFeed.ts";
import { ASKED_NOTICE_MS, arrivalFrom, closesOnClickAway, homeReduce, homeStart, markedLine, need, phArmable, shownOn, stepsAside, tabId, tabName, tabPanelId, typing, type HomeArrival, type Panel, type Tab } from "./home.ts";
import { jobStep, needMainWords, goLiveAnswer, reviewHeroSays, askHintNow, askRoute, blockerOf, blockLineFor, blockMainFor, fixOffered, MAIN_TOOL, heroCompact, homeFixRoute, jobLive, timeLine, clockOnly, HELLO_GRACE_MS, reviewLead, aboutWorthACard, needMainFor, agoWords, barPlaces, barStopCan, bringBackCan, heroWords, homeMode, homeStatus, mainFor, placeAfter, retryOwnsMain, recapShownLines, recapWorthACard, stopCan, undoCan, frontFollowed, frontKindOf, halfWay, heroLineSaid, heroStatusOf, homeFoot, statusLineShown, statusSubShown, type FrontKind, type MainAct } from "./homeHero.ts";
import { notePress, orderWays, readCounts, type Counts, type Way } from "./usedOften.ts";
import { homeKey } from "./homeKeys.ts";
import { rememberTab, savedTab } from "./dailyFeel.ts";
import { paletteMove, paletteRows, paletteShown, type PaletteAction, type PaletteRow } from "./palette.ts";
import { SetupList } from "./setupList.tsx";
import { setupList } from "./setupList.ts";
import { alwaysFile, approvalChoices, approvalWords } from "./approvals.ts";
import { useLook } from "./useLook.ts";
import { AGAIN_EVENT, onboardedNow } from "./firstRunAgain.ts";
import { ChangesCard } from "./changesCard.tsx";
import { RecentList } from "./recentList.tsx";
import { FlowMini } from "./flowflowMini.tsx";
import { barContext, barKeyChord, barStatusWords, statusWords, layoutOf, shortPath, sideOn, sidePlaces, sideRecent, useMoreBelow } from "./homeLayout.ts";
import { askChips, firstWayTip } from "./askChips.ts";
import { checkedAgo, lastFix, nowRows, restCards, restHero, restMainLabel, resultHero, sinceRows, workedFor } from "./homeRest.ts";
import { ShotPair } from "./homeRest.tsx";
import { heroMeaning, MEANING_COLOUR, PILL_MEANING, PLACE_COLOUR, PLACE_ICON, statusDot, type Colour } from "./meaning.ts";
import { reviewHead } from "./reviewHead.ts";
import { HomeSide } from "./homeSide.tsx";
import { GLASS_PANEL_ID, GlassTabs, GlassTop, glassTabId } from "./glassHome.tsx";
import { glassGreeting, glassGreetingWhole } from "./glass.ts";
import { materialOf } from "./lookfeel.ts";
import { ReviewCardView, REVIEW_ID } from "./reviewCard.tsx";
import { ReviewUndoPart } from "./reviewUndoPart.tsx";
import { lookCommand, undoCommand, undoOffered } from "./reviewUndo.ts";
// M58 UI 6 and UI 13: the check before going live's finish line and the Sign in to Vercel step.
import { ShipGatesPanel, SignInStep } from "./shipPanels.tsx";
import { WhyLivePanel } from "./whyLivePanel.tsx";
import { whyLiveCopy } from "./whyLive.ts";
import { detailShown, gateFixCommand, putOnlineShown, signingIn, type Gate } from "./shipFinish.ts";
import { shipSignIn } from "./commands.ts";
import { practiceKey } from "./commands.ts";
import { answerSignIn, chooseCost } from "./commands.ts";
import { privateOpenFindings, reachedLines } from "./findingShape.ts";
import { FindingList } from "./findingList.tsx";
import { isVague, vagueChoices, vagueStateOf, type VagueChoice } from "./vagueAsk.ts";
import type { ShipFlow } from "./model.ts";
import { changesWait, CLOSE_QUIETLY_MS, closesQuietly, dismissHow, keyWarned, reviewShown, silenceCommand } from "./review.ts";
import { sendBackCopy } from "./review.ts";
import { ShareReport, WalkThrough } from "./m76Panels.tsx";
import { tourFromReceipt, type TourStep } from "./tour.ts";
import { reviewRowLook } from "./reviewHistory.ts";
import type { ReviewUndo } from "./reviewUndo.ts";
import { askedRowLook, commandParts, projectName as shortProjectName, savedRowLook, thisWeekLine } from "./safetyNet.ts";
import { WeekPart } from "./weekSummary.tsx";
import { NumbersPart, SharePreview } from "./m88Panels.tsx";
import { shareFromTask } from "./shareReceipt.ts";
import { statusContext, statusLines, statusStep, type StatusLine, type StatusState } from "./spokenStatus.ts";
import type { AskedRowView, CaughtView, SavedJobView, SavedRowView } from "../../protocol/index.ts";
import { historyMeaning, taskName } from "./itemLook.ts";
import { verdictOf } from "./verdict.ts";
import { verdictMark } from "./ui/partsLogic.ts";

/** M40: an action's keys, as Key labels at the end of its row (only to see; the row's own name is what is read out). */
import { FirstLook } from "./firstLook.tsx";
import { S } from "./strings.ts";
import { failNote } from "./failwords.ts";
import { CheckDetail, checkParts } from "./checkDetail.tsx";
import { fileNames, undoneExcept } from "./undoWords.ts";
import { fixWhat, watchesOf } from "./watch.ts";
import { reviewModeOf, type NewFolderKind, type ReviewReasonKind, type ReviewRowView, type WatchKind, type WatchView } from "../../protocol/index.ts";
import { WatchPanel } from "./watchPanel.tsx";
import { activeGroup, buttonShown, followPendingAfter, invitation, learnShown, offLine, refusalNotice, toolOn, triedList, usedBy, useGroups } from "./groups.ts";
import { refusedEvent, refusedLine, type RefusedEvent } from "./sendRefused.ts";
import { PartBoundary } from "./partBoundary.tsx";
import { applyTextSize, textSize, textSizeFrom } from "./textsize.ts";
import { HandoffCard } from "./handoffCard.tsx";
import { RunwayAsk, SavedJobsList, type RunwayAskState } from "./runwayPanels.tsx";
import { resetOrWait, runwayNow, savedStartOutcome, warnBeforeJob } from "./runway.ts";
import { dropSavedJob, listSavedJobs, saveJob } from "./commands.ts";
import { tutorCheck, tutorForget, tutorList, tutorPractice } from "./commands.ts";
import { TutorPanel } from "./tutorPanel.tsx";
import { missedLead, practiceNotesDue, type Learned } from "./tutor.ts";
import { AiToolsNowRow, useDoneState } from "./aiToolsScreen.tsx";
import { StatusStrip } from "./statusStrip.tsx";
import { homeFacts, type NotchFactId } from "./notchQuick.ts";
import { sideTools, todayBesides, todayLine } from "./notchPeek.ts";
import { waitingTool, waitingWhy } from "./toolFinished.ts";
import { TodayLine } from "./todayLine.tsx";
import { NowRunway } from "./runwayRing.tsx";
import { anyConnected } from "./aiTools.ts";
import { SettingsView, lastPage } from "./settingsPage.tsx";
import { shapeAsk } from "./settingsFit.ts";
import { changeSetting, migrateFromPageStorage, setting, settingsReady, startSettings, useSetting } from "./settingsStore.ts";
import { memoryDate, offBoxAfter, offRecordAtStart, recapDue, toastMs } from "./memorySettings.ts";
import { webLink } from "./links.ts";
import { DRAFT_KEY, askKey, boxTakesKeyboard, draftToKeep, heardGoesTo, heardInto, heardKind, putBack, sendsItself, sentOutcome, type FollowAim, type HeardKind, type Sent } from "./askbox.ts";
import { aboutCopy, copyable, ehCopy, slCopy, explainCopy, receiptCopy, recapCopy, rescueCopy, researchCopy } from "./copytext.ts";
import { HISTORY_STATUSES, NO_FILTER, bringBackOffer, filterHistory, historyDays, historyFiltering, historyTime, historyUndo, type HistoryQuery, type HistoryStatus } from "./history.ts";
import { SEEN_VERSION_KEY, whatsNew, type Release } from "./whatsnew.ts";
import { DropList, useDrop } from "./dropRing.tsx";
import { Icon, type IconName } from "./icons.tsx";
import { FailingLine, lineOf } from "./failingLine.tsx";
import { Button, Dot, EmptyRow, Group, KeyLabel, Lead, ListGroup, ListRow, Menu, PlaceButton, PlacesGlide, ProofChip, Row, Said, Swap, Switch, Tag, Tile, Toast, VerdictLine } from "./ui/parts.tsx";
import { addFiles, addedLine, blocksDrop, carriesFiles, checkAttachments, chipLabel, forRequest, mergeAdded, pastedFiles, removeFile, shellReader, DOC_LIMIT_KEY, docLimitBytes, type Attached, type FileLike } from "./attachfiles.ts";
import { atLimit as atFreeLimit, lastFreeLine, proCovers, proTag } from "./plan.ts";
import { LimitPanel, ProTag } from "./planCard.tsx";
import { planNow, usePlan } from "./usePlan.ts";
import "./style.css";
import "./ui/look.css";
import "./ui/wide.css";
import "./ui/home.css";
import "./ui/homeFlow.css";
import "./ui/system.css";
import "./ui/pages.css";
import "./ui/fix.css";
import "./ui/homeNow.css";
import "./ui/black.css";
import "./ui/glass.css";
import "./ui/squibby.css";
import { checksOnOpen, Landing, onlyStreamChanged, revealTo, scrollerOf, STREAM_LINES, waitNeedsScroll, waitScroll } from "./homeFlow.ts";
import { changeSize } from "./changeSize.ts";
import { contentAtMs, fromOf } from "./homeShape.ts";
// M96: the small chat out of the notch (notchChat.ts, notchChat.tsx).
import { NotchChat } from "./notchChat.tsx";
import { chatClosesAway, chatFocusNext, chatHolds, resultStaysInChat } from "./notchChat.ts";
import { hoverGreeting } from "./notchMinimal.ts";
import { resultChips, type ChipId } from "./resultChips.ts";
/** How long a proven result keeps its landing attribute: long enough for the glow to play once (ui/homeFlow.css). */
const LAND_HOLD_MS = 2000;

// A command the shell will not pass on (the engine restarting, its queue full, a group switched off) is never a silent
// failure (must fix 13, bar rule 11): send says so in one plain line by default, through the card's model, so whatever was
// waiting for the answer stops waiting. sendQuiet is for the page's own background asks and for presses that handle a
// refusal themselves.
const sendQuiet = (cmd: unknown) => invoke("send_command", { cmd });
let refused: ((ev: RefusedEvent) => void) | null = null;
const send = (cmd: unknown) => { const p = sendQuiet(cmd); p.catch((e) => refused?.(refusedEvent(e, cmd))); return p; };
// Beta numbers: a fixed name, counted only if the person turned numbers on.
const SESSION_GAP_MS = 30 * 60 * 1000;
const count = (name: string) => { void sendQuiet(metricsNote(name)); };
// When the person last used the card. Kept only on this Mac, in this page's own storage. Where was I is asked for after the
// break the person chose (where.after, memorySettings.ts).
const SEEN_KEY = "companion.lastSeen";
const lastSeen = (): number => { try { return Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { return 0; } };
const touch = () => { try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch { /* storage may be unavailable */ } };
// While a person is composing text (Japanese, Chinese, Korean...) Enter and Esc belong to the input method, not to us.
const composing = (e: React.KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229;

// Fixes it with you: under the receipt, one line to say what is still wrong (Enter sends), and Try again after a task that
// was not done. Each one runs as a new checked task. It never takes keyboard focus by itself. Its words are kept by the card
// (`text`), so hold to talk can put spoken words into it (heardGoesTo, askbox.ts); Esc empties it first, and only an empty
// box lets Esc close Home as before.
// answer: the task ended on a question, so what is typed (or spoken) here is the answer to it.
function FollowUpBox({ project, retry, sending, text, setText, listening, onSent, onRefused, answer }: { project: string; retry: boolean; sending: boolean; text: string; setText: (t: string) => void; listening: boolean; onSent: (words: boolean) => void; onRefused: (e: unknown) => void; answer?: boolean }) {
  const sendIt = () => {
    const c = followUp(project, text);
    if (!c || sending) return;
    onSent(true); void sendQuiet(c).catch(onRefused); setText("");
  };
  return (
    <div className="followup">
      {retry && (
        <div className="row">
          <button className="btn primary" type="button" disabled={sending} onClick={() => { if (sending) return; onSent(false); void sendQuiet(retryTask(project)).catch(onRefused); }}>{S.tryAgain}</button>
          <span className="muted">{S.tryAgainHelp}</span>
        </div>
      )}
      <div className="row">
        <input type="text" autoComplete="off" spellCheck={false} value={text} disabled={sending} placeholder={listening ? S.followUpListening : answer ? S.followUpAnswer : S.followUpPlaceholder} aria-label={answer ? S.followUpAnswerLabel : S.followUpLabel}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !composing(e)) { e.preventDefault(); sendIt(); }
            if (e.key === "Escape" && !composing(e) && text) { e.preventDefault(); e.stopPropagation(); setText(""); }
          }} />
        <button className="btn" type="button" disabled={sending || !text.trim()} onClick={sendIt}>{sending ? S.followUpSending : S.followUpSend}</button>
      </div>
      <div className="line muted">{S.followUpHelp}</div>
    </div>
  );
}

/** M66 fix 4: Prompt help's text while it is written. Whole words, a chunk at a time (homeFlow.ts revealTo), in a box that
 *  keeps STREAM_LINES lines, pinned to the bottom under a top fade, so Home never grows or wobbles a line at a time. The
 *  box comes once with the first words and goes once when the answer is ready. */
function StreamBox({ text }: { text: string }) {
  const shown = useRef("");
  shown.current = revealTo(shown.current, text);
  return <div className="ph-stream line muted" style={{ "--stream-lines": STREAM_LINES } as React.CSSProperties}><p>{shown.current}</p></div>;
}

// M95: the answer to a check question, for the light tutor (Card sets it; the engine notes it once, if the tutor is on).
const tutorAnswer = { note: (_checkpoint: string, _right: boolean) => {} };
// title and note: the same box for an everyday fix's why (everyday.ts whyShown), open from the start there. tutor: false for
// that one, whose question is about an everyday app, not a fix in a project.
function ExplainBox({ e, title = S.explainTitle, note = S.explainCost, open = false, tutor = true }: { e: Explain; title?: string; note?: string; open?: boolean; tutor?: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <details className="explain" open={open}>
      <summary>{title} <span className="muted">· {note}</span></summary>
      <ul>{e.bullets.map((b, i) => <li className="line answer" key={i}>{b}</li>)}</ul>
      <div className="row"><CopyButton text={explainCopy(e)} label={S.copyAnswer} /></div>
      {e.question && (
        <div>
          <div className="line"><b>{S.explainCheck}:</b> {e.question.text}</div>
          <div className="row">
            {e.question.options.map((o, i) => <button key={i} className="btn" type="button" disabled={picked !== null} onClick={() => { setPicked(i); if (tutor && e.checkpoint) tutorAnswer.note(e.checkpoint, i === e.question!.correct); }}>{o}</button>)}
          </div>
          {picked !== null && <div className="line" role="status">{picked === e.question.correct ? S.explainRight : `${S.explainNot} ${e.question.options[e.question.correct]}`}</div>}
        </div>
      )}
    </details>
  );
}

// Opens a web address in the person's own browser, only when this button is pressed (rule: never from text the model
// wrote by itself). The site's real name is on the button. The Mac side checks the address again (share.rs web_link).
// This is the only place Home asks for a link to be opened (links.test.ts checks that).
// Once the page really opened, Home may step aside so the browser is not under it (home.stepAside; Card sets this).
const opened = { stepAside: () => {} };
function OpenButton({ url, onNote }: { url: string; onNote: (note: string) => void }) {
  const l = webLink(url);
  if (!l) return null;
  return <button className="btn" type="button" onClick={() => void invoke("open_link", { url: l.url }).then(() => { onNote(""); opened.stepAside(); }).catch((e) => onNote(String(e)))}>{S.openSite(l.host)}</button>;
}

// Copy: puts what the card shows on the clipboard, only on a press (copytext.ts hides anything that looks like a key again
// first). The Mac side writes it (copy_text, the same clipboard as Copy link); the page's own clipboard is the fallback.
// The page makes the Mac side's own check first (copyable), so the fallback only ever takes text the Mac side would have
// taken, never what it refused. Says so when it could not copy, so a failure is never silent.
// M117: name, when several copy buttons share one label (each Money and fines row), says which one it is to VoiceOver.
function CopyButton({ text, label, name }: { text: string; label: string; name?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  if (!text) return null;
  const copy = () => {
    setState("idle");
    const ok = copyable(text);
    if (ok === null) { setState("failed"); return; }
    void invoke("copy_text", { text: ok }).catch(() => navigator.clipboard?.writeText(ok) ?? Promise.reject(new Error("no clipboard"))).then(() => { setState("copied"); setTimeout(() => setState("idle"), 2500); }).catch(() => setState("failed"));
  };
  // The button keeps its name, so VoiceOver hears Copied or the failure on a polite line that is there before either.
  return <>
    <button className="btn" type="button" aria-label={name ?? label} onClick={copy}>{state === "copied" ? S.copied : label}</button>
    <span className={state === "failed" ? "line" : "sr"} role="status">{state === "copied" ? S.copied : state === "failed" ? S.copyFailed : ""}</span>
  </>;
}

// One research note and where it came from. Its source was written by the model, so it opens only on a press, and the
// button names the site it really goes to.
function ResearchNote({ text, source }: { text: string; source: string }) {
  const [note, setNote] = useState("");
  return (
    <div className="line">
      {text} <span className="muted">{source}</span> <OpenButton url={source} onNote={setNote} />
      {note && <div className="line" role="status">{note}</div>}
    </div>
  );
}

// A web address shown on Home, with its Open button.
/** When the job on screen started working (feel round 1): set when `on` turns true, cleared when it turns false. */
function useWorkSince(on: boolean): number | null {
  const [since, setSince] = useState<number | null>(null);
  useEffect(() => { setSince(on ? Date.now() : null); }, [on]);
  return on ? since : null;
}
/** How long a job has worked, " · 0:12", ticking once a second only while it is drawn. Hidden from VoiceOver: a count
 *  that changes every second would be read again and again. */
function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  return <span className="hero-elapsed" aria-hidden="true">{S.look.elapsed(Math.max(0, Math.floor((now - since) / 1000)))}</span>;
}

/** Memory while it looks up what it knows (feel round 1, 18 Nov 2026: one grey line squeezed under the places over an
 *  empty panel): three quiet rows in the list's own shape where the list will be, at the same top gap as every page, and
 *  after SLOW_MS a plain line with Try again, so a look up that never answers always has a next step. */
// Feel round 2 (19 Nov 2026): two seconds, then the quiet rows give way to the plain line and Try again.
const MEMORY_SLOW_MS = 2000;
/** Feel round 3 (19 Nov 2026): a look up that answers quickly never flashes the quiet rows first: they wait this long. */
export const MEMORY_SKELETON_MS = 150;
function MemoryLoading({ onRetry }: { onRetry: () => void }) {
  const [slow, setSlow] = useState(false);
  const [rows, setRows] = useState(false);
  useEffect(() => {
    const a = window.setTimeout(() => setRows(true), MEMORY_SKELETON_MS), b = window.setTimeout(() => setSlow(true), MEMORY_SLOW_MS);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, []);
  return (
    <div className="mem-loading">
      <p className="sr" role="status">{S.homeMemoryLoading}</p>
      {!slow && rows && <ul className="ui-mlist mem-skel" aria-hidden="true">{[0, 1, 2].map((i) => <li key={i} className="mem-skel-row"><i className="mem-skel-tile" /><span><i className="mem-skel-bar" /><i className="mem-skel-bar short" /></span></li>)}</ul>}
      {/* Feel round 3: the slow state is one small centred block (a quiet tile, the line, Try again under it), not one line
          run together with its button over an empty panel. */}
      {slow && <div className="mem-slow" role="status"><span className="ui-mtile mem-slow-tile" aria-hidden="true"><Icon name="memory" size={14} /></span><p className="mem-slow-line">{S.homeMemorySlow}</p><button className="btn secondary" type="button" onClick={() => { setSlow(false); setRows(true); onRetry(); }}>{S.tryAgain}</button></div>}
    </div>
  );
}

/** The bar's place buttons: the Places landmark in the tall Home, a plain group beside the wide Home's side list, which is the
 *  Places landmark there (the audit, item 51: two landmarks had the same name). */
function PlacesBox({ side, children }: { side: boolean; children: ReactNode }) {
  return side ? <div className="places">{children}</div> : <nav className="places" aria-label={S.look.placesLabel}>{children}</nav>;
}

/** The first letter capital (a headline that lost its "Practice:" in front). */
const capFirst = (t: string): string => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
/** M72 (the walkthrough, item 4): the key practice's Copy for my AI when its review is no longer on screen: the place, in the
 *  review's own words (never the key itself). Empty without a line to name, and then the button is not drawn. */
const practiceKeyCopy = (p: Problem | null | undefined): string => (p && p.kind === "line" ? S.homeNow.keyCopy(S.review.at(p.file, p.line)) : "");

function LinkLine({ label, url, strong }: { label: string; url: string; strong?: boolean }) {
  const [note, setNote] = useState("");
  return (
    <div className={`line${strong ? "" : " muted"}`}>
      {strong ? <b>{label}: {url}</b> : <>{label}: {url}</>} <OpenButton url={url} onNote={setNote} />
      {note && <div className="line" role="status">{note}</div>}
    </div>
  );
}

function OnlineBox({ f, project, onClose, onCheckAgain, onLesson, dispatch, whyLive }: { f: ShipFlow; project: string; onClose: () => void; onCheckAgain: () => void; onLesson: () => void; dispatch: (e: { type: string; [k: string]: unknown }) => void; whyLive?: ReactNode }) {
  const [ask, setAsk] = useState<"live" | "back" | null>(null);
  const [shared, setShared] = useState("");
  const liveId = useId(), rollId = useId();
  const busy = ["checking_gates", "deploying", "checking_preview"].includes(f.stage);
  return (
    <section className={`panel ${f.stage === "failed" || f.stage === "refused" || f.stage === "not_signed_in" ? "amber" : ""}`} role="status" aria-label={S.onlineTitle}>
      <h2>{S.onlineTitle}</h2>
      {detailShown(f) && <div className="line">{f.detail}</div>}
      {/* M58 UI 13: not signed in to Vercel: a step the person starts, never Terminal (shipPanels.tsx). */}
      <SignInStep f={f} onSignIn={() => { dispatch({ type: "ui.signInAsked" }); void send(shipSignIn(project)); }} onCheckAgain={onCheckAgain} onLesson={onLesson} open={(url) => <OpenButton url={url} onNote={setShared} />} />
      {f.previewUrl && <LinkLine label={S.previewAddress} url={f.previewUrl} />}
      {f.productionUrl && <LinkLine label={S.liveAddress} url={f.productionUrl} strong />}
      {f.stage === "ready" && f.canGoLive && ask !== "live" && <div className="row"><button id={liveId} className="btn primary" type="button" onClick={() => setAsk("live")}>{S.makeLive}</button></div>}
      {ask === "live" && f.previewUrl && (
        <ConfirmStep className="row" label={S.liveSure} back={liveId} onCancel={() => setAsk(null)}>
          <span className="line">{S.liveSure}</span>
          <button className="btn primary" type="button" onClick={() => { void send(shipLive(project, f.previewUrl!)); setAsk(null); }}>{S.liveYes}</button>
          <button className="btn" type="button" data-cancel onClick={() => setAsk(null)}>{S.planCancel}</button>
        </ConfirmStep>
      )}
      {f.stage === "live" && f.card && (
        <figure className="receipt-shot">
          <img src={`data:image/jpeg;base64,${f.card.image}`} alt={`${f.card.title} ${S.isLive}`} />
          <div className="row">
            <button className="btn primary" type="button" onClick={() => void invoke("save_share_card", { image: f.card!.image, title: f.card!.title }).then((n) => setShared(`${S.savedTo} ${String(n)}`)).catch((e) => setShared(failNote(e, "picture")))}>{S.savePicture}</button>
            <button className="btn" type="button" onClick={() => void invoke("copy_link", { url: f.card!.url }).then(() => setShared(S.linkCopied)).catch((e) => setShared(failNote(e, "link")))}>{S.copyLink}</button>
            <OpenButton url={f.card.url} onNote={setShared} />
          </div>
          {shared && <div className="line muted" role="status">{shared}</div>}
        </figure>
      )}
      {f.stage === "live" && ask !== "back" && <div className="row"><button id={rollId} className="btn" type="button" onClick={() => setAsk("back")}>{S.rollBack}</button>{whyLive}</div>}
      {ask === "back" && (
        <ConfirmStep className="row" label={S.rollSure} back={rollId} onCancel={() => setAsk(null)}>
          <span className="line">{S.rollSure}</span>
          <button className="btn primary" type="button" onClick={() => { void send(shipRollback(project)); setAsk(null); }}>{S.rollYes}</button>
          <button className="btn" type="button" data-cancel onClick={() => setAsk(null)}>{S.planCancel}</button>
        </ConfirmStep>
      )}
      {/* One way out. While a sign in still waits, it ends the sign in too (Vercel's login would otherwise keep running and
          hold the project); otherwise it only closes the box. */}
      {!busy && (signingIn(f)
        ? <div className="row"><button className="btn" type="button" onClick={() => void send(shipSignInStop(project))}>{S.going.signInStop}</button></div>
        : <div className="row"><button className="btn" type="button" onClick={onClose}>{S.onlineClose}</button></div>)}
    </section>
  );
}

/** QA1: how long after Stop everything nothing opens the small chat out by itself (the shell is folding Home away then). */
const STOP_FOLD_MS = 2000;

// What I did: the project's tasks, newest first, with a search by words in their name and by how they ended (history.ts).
// Without a search the newest 20 show; with one, every match among the tasks the engine sent.
// Undo (finding H): on the newest task that changed files only (history.ts historyUndo), with the same yes / keep question and
// the same words as the receipt's Undo. The state is the page's one undo (m.undo), so the receipt on Now shows the same step.
// focus: the task a recent fix on Now opened (F28): its row is scrolled to and flashes once, as a Settings search hit does.
// M71 (one structure): the lead ("What Squibby did", with its count), then the one grouped list: a row per task, its tile
// in the colour of how it ended (meaning.ts: green proven, red failed, grey stopped, orange undone), its name, how it ended
// and the files it changed, and when on the right (the time today, else the day; history.ts historyDays). Undo is the
// newest changing task's one action. A press on a row opens its save point's marks (Star, Name it) under the list. No
// cost (F29). Empty: one row that says what will appear, with one action.
/** Round 2: the hold to talk panel on Now always has a way out, except while it listens, writes the words down or
 *  downloads (those end by themselves). needs_model offers Not now beside the download instead. */
const VOICE_NO_CLOSE = ["listening", "transcribing", "downloading", "needs_model"];
export const voiceHasClose = (stage: string): boolean => !VOICE_NO_CLOSE.includes(stage);
/** How long a "typed" or "copied" line stays on Now before it clears itself (ms): the words landed, nothing to answer. */
export const VOICE_SAID_MS = 4000;
const VOICE_CLOSED = { type: "ui.voiceClosed" } as const;

/** Round 2: an Undo that failed says why and always offers a next step: Try again asks the same question again (for the
 *  same checkpoint), Close puts the line away. */
function UndoFailed({ u, dispatch }: { u: UndoState; dispatch: (e: { type: string; [k: string]: unknown }) => void }) {
  return (<>
    <div className="line" role="alert">{u.note}</div>
    <div className="row">
      <button className="btn" type="button" onClick={() => dispatch(u.back ? { type: "ui.bringBackAsked" } : { type: "ui.undoAsked", checkpoint: u.checkpoint })}>{S.undoAgain}</button>
      <button className="btn quiet" type="button" onClick={() => dispatch({ type: "ui.undoClosed" })}>{S.undoDismiss}</button>
    </div>
  </>);
}

function HistoryPanel({ items, reviews = [], saved = [], asked = [], caught = null, q, setQ, undoState: u, project, keepsMine, dispatch, focus, askedFocus = null, now, onAsk, onPractice, shotFor, reviewUndo = null, undoFor, askUndo }: { items: HistoryItem[]; reviews?: ReviewRowView[]; saved?: SavedRowView[]; asked?: AskedRowView[]; caught?: CaughtView | null; q: HistoryQuery; setQ: (q: HistoryQuery) => void; undoState: UndoState | null; project: string; keepsMine: boolean; dispatch: (e: { type: string; [k: string]: unknown }) => void; focus?: number | null; askedFocus?: string | null; now: number; onAsk?: () => void; onPractice?: () => void; shotFor?: (checkpoint: string) => string | undefined;
  /** M101: Put these files back on a review's row: the flow open now, how to draw it under a row, and the row's press. */
  reviewUndo?: ReviewUndo | null; undoFor?: (batch: string, idBase: string) => ReactNode; askUndo?: (batch: string) => void }) {
  useEffect(() => { if (focus != null) document.getElementById(`history-${focus}`)?.scrollIntoView({ block: "center" }); }, [focus]);
  // The M103 review: See in History on Now's saved logins notice opens here at its row (the newest with that command).
  const askedAt = askedFocus ? asked.find((x) => x.kind === "login" && x.command === askedFocus)?.id ?? null : null;
  useEffect(() => { if (askedAt != null) document.getElementById(`asked-${askedAt}`)?.scrollIntoView({ block: "center" }); }, [askedAt]);
  // M77: the week's count, one line under the lead, only when the setting is on and there is something (read on every render).
  const weekOn = useSetting("history.thisWeek") !== false;
  const weekLine = thisWeekLine(caught, weekOn);
  const filtering = historyFiltering(q);
  const shown = filtering ? filterHistory(items, q) : items.slice(0, 20);
  const undoId = useId();
  const offers = project ? shown.map((h) => historyUndo(items, h, u?.stage === "done" ? u.checkpoint : null)) : [];
  // QA1: Bring back on a row an Undo took back (its safety copy still kept), as a result's own card offers it.
  const bring = project ? shown.map((h) => bringBackOffer(items, h)) : [];
  // The task whose marks are open under the list (a press on its row), or the one an Undo is being asked about.
  const [sel, setSel] = useState<number | null>(null);
  const picked = shown.find((h) => h.id === sel) ?? null;
  // M88 (b): the task whose Share what my AI did preview is open (under its row).
  const [sharing, setSharing] = useState<number | null>(null);
  // QA1: a Bring back asked from a row is about the Undo's safety copy, so it is found by that copy too.
  const asking = u && project ? shown.find((h) => (h.checkpoint && h.checkpoint === u.checkpoint) || (u.back && h.undoSafety === u.checkpoint)) ?? null : null;
  const name = project.split("/").filter(Boolean).at(-1) ?? project;
  // When: the time today, else the day (historyDays), so one list holds every day.
  // The Undo question for a task, right under its row (the same words as the receipt's).
  const undoAsk = (h: HistoryItem) => { const backId = `${undoId}-${h.id}`;
    // QA1: Bring back, asked from this row after an Undo: the same question and words as on a result.
    if (u!.back) { const fix = h.proof === "passed"; return (<div className="hist-extra">
        {u!.stage === "confirm" && (
          <ConfirmStep className="line" label={S.bringBackSure} back={backId} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.bringBackSure}</div>
            <div className="row">
              <button className="btn" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, u!.checkpoint)); }}>{S.bringBackYes}</button>
              <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.bringBackNo}</button>
            </div></ConfirmStep>
        )}
        {u!.stage === "working" && <div className="line" role="status">{fix ? S.bringBackWorking : S.bringBackChangesWorking}</div>}
        {u!.stage === "failed" && <UndoFailed u={u!} dispatch={dispatch} />}
        {u!.stage === "done" && <div className="line" role="status">{u!.yours?.length ? S.bringBackExcept(u!.yours.length, fileNames(u!.yours)) : fix ? S.bringBackDone : S.bringBackChangesDone}</div>}
      </div>); }
    return (<div className="hist-extra">
        {u!.stage === "confirm" && (
          <ConfirmStep className="line" label={S.undoSure} back={backId} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.undoSure}</div><div>{keepsMine ? S.undoKeeps : S.undoReplaces}</div><div className="muted">{undoLimitsLine([])}</div>
            <div className="row">
              <button className="btn danger" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, h.checkpoint!)); }}>{S.undoYes}</button>
              <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.undoNo}</button>
            </div></ConfirmStep>
        )}
        {u!.stage === "working" && <div className="line" role="status">{S.undoWorking}</div>}
        {u!.stage === "failed" && <UndoFailed u={u!} dispatch={dispatch} />}
        {u!.stage === "done" && <div className="line" role="status">{u!.yours?.length ? undoneExcept(u!.yours) : S.undone}{u!.recovered ? ` ${S.undoRecovered}` : ""}{u!.large ? ` ${S.undoLarge}` : ""}</div>}
      </div>); };
  // Tasks, reviews and (M77) saved copies in one list, newest first (a task by when it ended or started, a review by when
  // it ran, a saved copy by when it was taken).
  // M85: and the asks, each with its reason (never while a search filters the list, like reviews and saved copies).
  const byTime = (tasks: HistoryItem[], rs: ReviewRowView[], sv: SavedRowView[]) => [
    ...tasks.map((h, i) => ({ kind: "task" as const, h, i, at: Date.parse(h.endedAt ?? h.startedAt) || 0 })),
    ...rs.map((x) => ({ kind: "review" as const, x, at: Date.parse(x.at) || 0 })),
    ...sv.map((x) => ({ kind: "saved" as const, x, at: Date.parse(x.at) || 0 })),
    ...(filtering ? [] : asked).map((x) => ({ kind: "asked" as const, x, at: Date.parse(x.at) || 0 })),
  ].sort((a, b) => b.at - a.at);
  const running = items.some((x) => x.status === "running");
  // M77: the Undo question for a saved copy, right under its row (the same words as a task's).
  const savedAsking = u && project ? saved.find((x) => x.checkpoint === u.checkpoint) ?? null : null;
  const when = (h: HistoryItem) => { const day = historyDays([h], now, S.screens)[0]; return day && day.label !== S.screens.today ? day.label : historyTime(h, now) ?? agoWords(h.endedAt ?? h.startedAt, now); };
  return (
    <section className="panel bare hist" aria-label={S.recentTitle}>
      <h2 className="sr">{S.recentTitle}</h2>
      <Lead className="hist-lead" title={<p className="ui-lead-title" role="heading" aria-level={2}>{S.screens.historyLead}</p>}
        line={<p className="ui-lead-line">{items.length ? S.screens.historyCount(items.length, name) : S.screens.historyNone(name)}</p>} />
      {weekLine && <div className="line hist-week" role="status">{weekLine}</div>}
      {items.length > 0 && (
        <div className="row hist-search" role="search">
          <input type="search" autoComplete="off" spellCheck={false} value={q.words} placeholder={S.historySearch} aria-label={S.historySearch}
            onChange={(e) => setQ({ ...q, words: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Escape" && !composing(e) && q.words) { e.preventDefault(); e.stopPropagation(); setQ({ ...q, words: "" }); } }} />
          <Menu label={S.historyStatusLabel} size="md" value={q.status} options={HISTORY_STATUSES.map((s) => ({ id: s, label: S.historyStatus[s] }))} onChange={(status: HistoryStatus) => setQ({ ...q, status })} />
          {filtering && <button className="btn" type="button" onClick={() => setQ(NO_FILTER)}>{S.historyClear}</button>}
        </div>
      )}
      {items.length > 0 && <div className={filtering ? "line muted" : "sr"} role="status" aria-live="polite">{filtering ? (shown.length ? S.historyMatches(shown.length, items.length) : S.historyNoMatch) : ""}</div>}
      {filtering && items.length >= 50 && <div className="line muted">{S.historyRecent}</div>}
      {/* Nothing yet: what will appear here, and one way to start (spec 2.4), never a lone grey sentence. */}
      {items.length === 0 && (
        <ListGroup label={S.recentTitle}>
          <EmptyRow icon="undo" title={S.screens.historyEmptyTitle} line={S.screens.historyEmptyLine} backdrop={<DitherBg />} example={{ colour: MEANING_COLOUR.proven, icon: "tick", ...S.screens.historyExample }}
            action={onPractice ? { label: S.screens.startPractice, colour: "purple", onClick: onPractice } : onAsk ? { label: S.screens.askFirst, onClick: onAsk, colour: "blue" } : null} />
        </ListGroup>
      )}
      {/* M72 (the engineer's low list: one list per screen): the reviews of changes (M57 feature 1) are rows of the same
          list, by time, each with its rating's colour, the rating in words, what was done with it and the files by name only.
          Not searched with the tasks, so a search shows tasks only. */}
      {(shown.length > 0 || ((reviews.length > 0 || saved.length > 0 || asked.length > 0) && !filtering)) && (
        <ListGroup label={S.recentTitle}>
          {byTime(shown, filtering ? [] : reviews, filtering ? [] : saved).map((row) => {
            // M85: an ask, with its reason: the person's own AI tool asked them, or Squibby's own card did and what they said.
            if (row.kind === "asked") { const x = row.x, l = askedRowLook(x); return (
              // The M103 review: the mark in the row's own colour (Stopped red, Let through amber), and the AI tool by name.
              <ListRow key={`asked-${x.id}`} rowId={`asked-${x.id}`} flash={askedAt === x.id} colour={l.tone} factColour={l.tone} icon="shield" title={<>{l.lead} <code className="hist-cmd">{commandParts(l.command).map((w, i) => <Fragment key={i}>{i > 0 ? " " : ""}<span className={w.whole ? "hist-word" : undefined}>{w.text}</span></Fragment>)}</code></>} line={[l.line, l.who, agoWords(x.at, now).replace(/ /g, "\u00a0")].filter(Boolean).join(" · ")} fact={l.mark} />
            ); }
            if (row.kind === "review") { const x = row.x, l = reviewRowLook(x, now);
              // M101: Put these files back under the row, while its versions are kept; greyed, with why, once they are not.
              const idBase = `${undoId}-review-${x.id}`, flow = reviewUndo && x.batch && reviewUndo.batch === x.batch && reviewUndo.where === "history" ? reviewUndo : null;
              const offer = !!x.batch && !!project && !!askUndo && (x.undo === "ok" || x.undo === "gone");
              const stepsAside = !!flow && flow.stage !== "refused";
              return (
              <Fragment key={`review-${x.id}`}>
                <ListRow colour={l.tone === "good" ? "green" : l.tone === "bad" ? "red" : "orange"} icon={l.icon} title={l.name} line={<>{l.meta}{x.undo === "gone" ? ` · ${S.reviewUndo.goneLine}` : ""}<code className="hist-files">{l.files}</code></>}
                  // One press on the right: with Put back there, the row's Review fact steps aside (the M101 review).
                  fact={offer && !stepsAside ? undefined : l.mark}
                  action={offer && !stepsAside ? { id: `${idBase}-row`, label: S.reviewUndo.rowButton, colour: "orange", disabled: x.undo === "gone", ariaLabel: x.undo === "gone" ? `${S.reviewUndo.button}: ${S.reviewUndo.goneLine}` : `${S.reviewUndo.button}: ${l.name}`, onClick: () => askUndo!(x.batch!) } : null} />
                {flow && undoFor && <li className="ui-mrow hist-extra-row"><div className="hist-extra">{undoFor(x.batch!, idBase)}</div></li>}
              </Fragment>
          ); }
            // M77: a saved copy before a destructive command of the person's own AI tool, with Undo (the shadow copy, never git).
            if (row.kind === "saved") { const x = row.x, l = savedRowLook(x, { running, undoing: undoBusy(u) }); const backId = `${undoId}-saved-${x.id}`; return (
              <Fragment key={`saved-${x.id}`}>
                <ListRow rowId={`saved-${x.id}`} colour={x.undone ? "orange" : "blue"} icon={x.undone ? "undo" : "shield"} title={l.title} line={`${l.line} · ${agoWords(x.at, now)}`} fact={l.mark}
                  action={l.undo && project ? { id: backId, label: S.historyUndo, colour: "orange", ariaLabel: `${S.historyUndo}: ${l.title}`, onClick: () => dispatch({ type: "ui.undoAsked", checkpoint: x.checkpoint }) } : null} />
                {savedAsking?.id === x.id && u && <li className="ui-mrow hist-extra-row"><div className="hist-extra">
                  {u.stage === "confirm" && (
                    <ConfirmStep className="line" label={S.undoSure} back={backId} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.undoSure}</div><div>{keepsMine ? S.undoKeeps : S.undoReplaces}</div><div className="muted">{undoLimitsLine([])}</div>
                      <div className="row">
                        <button className="btn danger" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, x.checkpoint)); }}>{S.undoYes}</button>
                        <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.undoNo}</button>
                      </div></ConfirmStep>
                  )}
                  {u.stage === "working" && <div className="line" role="status">{S.undoWorking}</div>}
                  {u.stage === "failed" && <UndoFailed u={u} dispatch={dispatch} />}
                  {u.stage === "done" && <div className="line" role="status">{u.yours?.length ? undoneExcept(u.yours) : S.undone}{u.recovered ? ` ${S.undoRecovered}` : ""}{u.large ? ` ${S.undoLarge}` : ""}</div>}
                </div></li>}
              </Fragment>
            ); }
            const h = row.h, i = row.i;
            const backId = `${undoId}-${h.id}`, task = taskName(h.label), meaning = historyMeaning(h);
            const v = h.status === "running" ? null : verdictOf(historyFacts(h));
            const lineWords = [historyWords(h), (h.changed ?? 0) > 0 ? S.screens.filesChanged(h.changed ?? 0) : ""].filter(Boolean).join(" · ");
            return <Fragment key={h.id}><ListRow rowId={`history-${h.id}`} flash={focus === h.id} colour={MEANING_COLOUR[meaning]} icon={v ? verdictMark(v).mark : "spin"}
              title={<>{task}<SaveMarksLine lastWorking={h.lastWorking} star={h.star} name={h.name} /></>}
              line={<>{lineWords}{when(h) ? <>{lineWords ? " · " : ""}<time className="hist-time" dateTime={h.endedAt ?? h.startedAt}>{when(h)}</time></> : null}</>}
              onOpen={h.checkpoint && project ? () => setSel(sel === h.id ? null : h.id) : undefined} openLabel={h.checkpoint ? `${S.fix.star}, ${S.fix.nameIt}: ${task}` : undefined}
              action={offers[i] === "undo" && !undoBusy(u) ? { id: backId, label: S.historyUndo, colour: "orange", ariaLabel: `${S.historyUndo}: ${task}`, onClick: () => dispatch({ type: "ui.undoAsked", checkpoint: h.checkpoint }) }
                : bring[i] && !undoBusy(u) ? { id: backId, label: bring[i]!.fix ? S.bringBack : S.bringBackChanges, colour: "blue", ariaLabel: `${bring[i]!.fix ? S.bringBack : S.bringBackChanges}: ${task}`, onClick: () => dispatch({ type: "ui.bringBackRowAsked", checkpoint: bring[i]!.safety }) } : null}
              expanded={h.checkpoint && project ? sel === h.id : undefined} />
              {/* M72 (the walkthrough, item 9): the Undo question and the opened row's Star and Name it sit right under the
                  row they belong to, never at the foot of the page. */}
              {asking?.id === h.id && h.checkpoint && <li className="ui-mrow hist-extra-row">{undoAsk(h)}</li>}
              {picked?.id === h.id && h.checkpoint && project && !undoBusy(u) && <li className="ui-mrow hist-extra-row" role="group" aria-label={task}>
                <SaveMarksActions star={h.star} name={h.name} subject={task} onMark={(mk) => void send(markSave(project, h.checkpoint!, mk))} />
                {/* M88 (b): Share what my AI did, for a task that ended: the preview first, then Save. */}
                {h.status !== "running" && sharing !== h.id && <div className="row"><button className="btn" type="button" aria-label={S.m88.share.buttonLabel(task)} onClick={() => setSharing(h.id)}>{S.m88.share.button}</button></div>}
                {sharing === h.id && <SharePreview id={`share-${h.id}`} doc={shareFromTask(h, project, new Date(now), h.checkpoint ? shotFor?.(h.checkpoint) : undefined)} onClose={() => setSharing(null)} send={send} />}
              </li>}
            </Fragment>;
          })}
        </ListGroup>
      )}
      {/* Feel round 2 (19 Nov 2026): History leads with its search and its list; the week and the numbers follow it, so after
          ten visits the person no longer scrolls past them. M79: the weekly summary, on this row's press only. M88 (a): Your
          numbers, on this row's press only (off in Settings, Privacy). */}
      {project && <div className="hist-more"><WeekPart project={project} send={send} /><NumbersPart project={project} send={send} /><TeamPart send={send} /></div>}
    </section>
  );
}

// M69 (the YC benchmark spec 3.7): each section named for what it is about ("About my-shop", "About you"), each line with
// its source, Edit and Forget; the erase button says its subject. Empty: one greyed example line with its source, marked as
// an example, and the one sentence on how the list fills in. Nothing in the example is stored.
// M71 (one structure): each section is a titled grouped list, one row per note: its pink tile, the note, where it came
// from, and Forget on the right. A press on the note edits it in place.
/** How long Forget's Undo stays (M72): a few seconds, then the note is forgotten for good. */
const FORGET_MS = 6000;
function MemoryList({ title, scope, lines, project, eraseLabel }: { title: string; scope: "project" | "profile"; lines: MemoryLine[]; project: string; eraseLabel: string }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  // Each line's own row button, so the keyboard goes back to it after the line is saved or Esc puts the box away.
  const base = useId(), editId = (line: string) => `${base}-edit-${line}`, eraseId = `${base}-erase`;
  const save = (id: string) => { void send(editLine(project, scope, id, text)); setEditing(null); focusBack(editId(id)); };
  // M72 (the walkthrough, item 10): Forget takes the note off the list at once and says so, with Undo for a few seconds;
  // only when that time is up is it forgotten for good. A second Forget, or leaving the page, sends the one waiting first.
  const [pending, setPending] = useState<MemoryLine | null>(null);
  const waiting = useRef<MemoryLine | null>(null); waiting.current = pending;
  const commitForget = () => { const p = waiting.current; if (p) void send(forgetLine(project, scope, p.id)); setPending(null); };
  const forgetSoon = (l: MemoryLine) => { if (waiting.current) void send(forgetLine(project, scope, waiting.current.id)); setPending(l); };
  useEffect(() => () => { if (waiting.current) void send(forgetLine(project, scope, waiting.current.id)); }, []);
  const shownLines = lines.filter((l) => l.id !== pending?.id);
  const icon = scope === "project" ? "memory" : "person";
  return (
    <div className="mem-section" role="group" aria-label={title}>
      <ListGroup label={title} shown>
        {shownLines.length === 0 && (
          <ListRow colour="grey" icon={icon} title={<span className="note-example">{S.screens.example[scope].text}</span>}
            line={<>{S.screens.example[scope].source} · {S.screens.exampleTag}</>} />
        )}
        {shownLines.map((l) => editing === l.id ? (
          <li className="ui-mrow mem-editing" key={l.id}>
            <input ref={focusIfLost} type="text" value={text} aria-label={`${S.memoryEdit}: ${l.text}`} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(l.id); } if (e.key === "Escape") { e.stopPropagation(); setEditing(null); focusBack(editId(l.id)); } }} />
            <button className="ui-mrow-act" data-c="blue" type="button" onClick={() => save(l.id)}>{S.memorySave}</button>
          </li>
        ) : (
          // A note is one row: the fact in plain words, then its source, so every line can be forgotten.
          <ListRow key={l.id} id={editId(l.id)} colour="pink" icon={icon} title={l.text} line={`${S.memoryFrom} ${l.source}${l.date ? `, ${memoryDate(l.date)}` : ""}`}
            onOpen={() => { setEditing(l.id); setText(l.text); }} openLabel={`${S.memoryEdit}: ${l.text}`}
            action={{ label: S.memoryForget, colour: "grey", ariaLabel: `${S.memoryForget}: ${l.text}`, onClick: () => forgetSoon(l) }} />
        ))}
      </ListGroup>
      {pending && <Toast text={S.memoryForgotten(pending.text)} action={S.memoryUndo} onAction={() => setPending(null)} onDone={commitForget} ms={FORGET_MS} />}
      {shownLines.length === 0 && <p className="page-caption">{S.screens.memoryEmpty}</p>}
      {/* Round 2: Erase only beside notes that show, never beside the grey example. */}
      {shownLines.length > 0 && !sure && <div className="row mem-erase-row"><Button id={eraseId} kind="quiet" className="mem-erase" onClick={() => setSure(true)}>{eraseLabel}</Button></div>}
      {sure && (
        <ConfirmStep className="row mem-ask" label={S.memoryEraseSure} back={eraseId} onCancel={() => setSure(false)}>
          <span className="line">{S.memoryEraseSure}</span>
          {/* Round 2: Erase covers a Forget still waiting, so that one is dropped unsent (never a late forget of a gone line). */}
          <button className="btn danger" type="button" onClick={() => { waiting.current = null; setPending(null); void send(eraseMemory(project, scope)); setSure(false); }}>{S.memoryEraseYes}</button>
          <button className="btn" type="button" data-cancel onClick={() => setSure(false)}>{S.planCancel}</button>
        </ConfirmStep>
      )}
    </div>
  );
}

export function Card() {
  const [m, dispatch] = useModel();
  // Pro (the payments spec, T17): the plan on this Mac, from the shell. With payments off it is { paymentsOn: false } and
  // nothing on Home changes: no tag, no limit card, no line under Fix it.
  const pro = usePlan();
  // A command of a tool whose group is switched off is refused with one plain line (the shell, then the engine). The line is
  // shown, and whatever waiting state the press had set is closed, so nothing stays on "checking", "fixing" or "asking".
  // Every refusal is said, not only a group switched off (must fix 13).
  const explainRefusal = (e: unknown) => dispatch({ type: "app.notice", message: refusedLine(e) });
  // M104: Try again on a fix's receipt: Fix it again for the same review, only for what is still there. The same gates as
  // Fix it on the review card (the drive group on, Free's limit); its own question was answered by the first press.
  const recheckRetry = () => {
    const r = nowModel.current.receipt;
    if (!r?.rechecked || r.retrying || !project) return;
    if (!toolOn("drive")) { dispatch({ type: "app.notice", message: offLine() }); return; }
    if (atFreeLimit(planNow(), nowModel.current.proUsage ?? null)) { dispatch({ type: "ui.proLimit", reason: "fixes", resetsOn: nowModel.current.proUsage?.resetsOn }); return; }
    dispatch({ type: "ui.recheckRetry", batch: r.rechecked.batch });
    void sendQuiet(reviewFix(project, r.rechecked.batch)).catch((e) => dispatch({ type: "ui.recheckRetryFailed", reason: refusalNotice(e) }));
  };
  const sendOrExplain = (cmd: unknown, closed?: () => void): Promise<void> => sendQuiet(cmd).then(() => undefined, (e) => { closed?.(); explainRefusal(e); });
  // Where send's refusals go: this card's model (protocol.error), as if the engine had refused the command itself.
  useEffect(() => { refused = (ev) => dispatch(ev); return () => { refused = null; }; }, [dispatch]);
  // M89 (the review): a saved Rescue whose send the shell refused stays on the saved list (onSavedEvent hears the refusal
  // too). Set after the line above, with the same deps, so it always wraps the current one.
  useEffect(() => { const base = refused; refused = (ev) => { onSavedEvent.current(ev); base?.(ev); }; return () => { refused = base; }; }, [dispatch]);
  // The model as it is now, for callbacks set up once (a click elsewhere, a practice button pressed after a change).
  const nowModel = useRef(m); nowModel.current = m;
  // Groups of tools (F20): re-draws when a group is switched; the buttons of a group that is off are not drawn.
  const groups = useGroups();
  // The first real use of a tool is kept on this Mac (tried, groups.tried), only from what the engine reports, and only once.
  // A follow up's task is told apart from a new one by the press that started it.
  const followPending = useRef(false);
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string } | null;
      const used = usedBy(ev, { followUp: followPending.current, walk: !!nowModel.current.walk });
      followPending.current = followPendingAfter(ev, followPending.current);
      const done = triedList();
      for (const tool of used) if (!done.includes(tool)) void invoke("tried_mark", { tool }).catch(() => {});
    });
    return () => { off.then((f) => f()); };
  }, []);
  // The keys every job uses now (keymap.rs keeps them): every line on the card that names a key is filled from them.
  const keys = useKeys();
  useEffect(() => { void invoke("key_map").then((v) => setKeysNow(keysFrom(v))).catch(() => {}); }, []);
  // Home (F18): the card in tabs. Each part of the old card shows only on its own tab, or on every tab (home.ts); a tab
  // that needs the person is shown by itself, once per new need, and said out loud because the keyboard focus does not
  // move there.
  const [home, homeDispatch] = useReducer(homeReduce, undefined, () => homeStart(savedTab()));
  const show = (p: Panel) => shownOn(p, home.tab, m);
  // Round 2: an Undo that finished with nothing left to answer clears itself after a short read, and one that failed or
  // finished clears when the person goes to another place, so no Undone or error line stays up for good.
  const undoNow = m.undo, undoDone = undoNow?.stage === "done" && undoSettled(undoNow);
  useEffect(() => {
    if (!undoDone) return;
    const id = setTimeout(() => { if (undoSettled(nowModel.current.undo)) dispatch({ type: "ui.undoClosed" }); }, UNDO_DONE_MS);
    return () => clearTimeout(id);
  }, [undoDone, undoNow?.checkpoint]);
  const voiceSaid = m.voice?.stage === "typed" || m.voice?.stage === "copied";
  useEffect(() => {
    if (!voiceSaid) return;
    const id = setTimeout(() => { const st = nowModel.current.voice?.stage; if (st === "typed" || st === "copied") dispatch(VOICE_CLOSED); }, VOICE_SAID_MS);
    return () => clearTimeout(id);
  }, [voiceSaid, m.voice?.text]);
  const tabWas = useRef(home.tab);
  useEffect(() => {
    if (tabWas.current === home.tab) return;
    tabWas.current = home.tab;
    if (undoSettled(nowModel.current.undo)) dispatch({ type: "ui.undoClosed" });
  }, [home.tab]);
  const needNow = need(m);
  useEffect(() => {
    const a = document.activeElement as HTMLElement | null;
    // When something needs me (home.goToNeeds): go to its tab, as F18 asks, or only mark it. A question waiting for an
    // answer, and Prompt help or the error explainer, open Now either way (home.ts). What was only marked is said out loud
    // when Speak to me is on.
    const act = { type: "need" as const, need: needNow, typing: typing(a && a !== document.body ? { tag: a.tagName, editable: a.isContentEditable } : null, document.hasFocus()), markOnly: setting("home.goToNeeds") === "markTab" };
    const said = markedLine(home, act);
    homeDispatch(act);
    if (said && speechOn()) sayIt(said, false);
  }, [needNow?.key ?? ""]);
  // A tab shown by itself took away what had the keyboard: it goes to that tab, so Esc and the arrows keep working.
  useEffect(() => { takeIfLost(() => placeEl(home.tab)); }, [home.tab]);
  const root = useRef<HTMLElement>(null);
  // M66: the black shape Home grows out of the notch in, and its state (homeStage.tsx).
  const homeStage = useHomeStage();
  // Feel round 1 (18 Nov 2026): the X, Escape and the chat's close start the fold on this page at once, then tell the shell
  // (close_card always closes, shell_setup.rs). Waiting for the shell's "closing" first put a round trip before any motion.
  const closeHome = () => { homeStage.close(); void invoke("close_card"); };
  const stageOpen = useRef(homeStage.open); stageOpen.current = homeStage.open;
  // Where the keyboard goes back to for a place: its round button, or on Now (which has none) the ask box.
  const placeEl = (t: Tab): HTMLElement | null => document.getElementById(tabId(t)) ?? (t === "now" ? box.current : null);
  // The mic beside the ask box says how to hold to talk (the keys work in any app).
  // A gentle line under the ask box when a press needs words first (Start, Show me or Explain with the box empty). It has a
  // Close button, and typing clears it.
  const [askHint, setAskHint] = useState<string | null>(null);
  const needWords = (line: string) => { setAskHint(line); box.current?.focus(); };
  // What is open is measured, not the column it sits in (that column is as tall as the window, so it could never shrink).
  const inner = useRef<HTMLDivElement>(null);
  // M55, smooth motion: Home's parts, and the cards of the place open (smoothMotion.ts useHomeMotion).
  const work = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  // Which page of Settings is open, or what a deep link names (a page, a group, a setting): the last page viewed at first.
  const [setPlace, setSetPlace] = useState<string>(() => lastPage());
  // M96: Home opened as the small chat out of the notch (the shell's "opened" says so, main.rs open_card_then). Home's one ask
  // box is then the chat's field: `box` reads whichever field shows (Home's own box, or the chat's), so Return, voice words,
  // the warm up, the character's eyes and every hint go to the field the person sees, and the words move across when the
  // chat opens out (nothing typed is lost). React sets Home's own box through it, as before.
  const [chat, setChat] = useState(false);
  // The chat mic's press says the keys to hold as Squibby's bubble; typing keeps it (the M96 review: it went at the first
  // key, so the press looked broken). Hold to talk itself, or the chat closing, puts it away.
  const [micSaid, setMicSaid] = useState<string | null>(null);
  const chatOn = useRef(false); chatOn.current = chat;
  // Whether the small chat can hold what goes on now (notchChat.ts chatHolds), read as Home opens; set further down.
  const chatHoldsNow = useRef<() => boolean>(() => true);
  const homeBox = useRef<HTMLTextAreaElement | null>(null), chatBox = useRef<HTMLTextAreaElement | null>(null);
  // QA1: when the chat's field goes (the chat closed by its Close, Esc or a click elsewhere), the words typed in it move into
  // Home's own box, as opening out does, so the next chat or Home has them (it lost them).
  const chatLast = useRef<HTMLTextAreaElement | null>(null);
  const chatBoxRef = useCallback((el: HTMLTextAreaElement | null) => { chatBox.current = el; if (el) chatLast.current = el; }, []);
  const box = useRef<RefObject<HTMLTextAreaElement | null>>({
    get current() { return chatOn.current ? chatBox.current : homeBox.current; },
    set current(el: HTMLTextAreaElement | null) { homeBox.current = el; },
  }).current;
  // Words in the ask box (or in a follow up's) are being typed: Home never closes on a click elsewhere then (home.ts).
  // Round 1: only words in the field that has the keys. A draft put back from before (askbox.ts) is kept anyway, so it never
  // holds Home or the chat open.
  const typingNow = (): boolean => { const a = document.activeElement; return (a instanceof HTMLTextAreaElement || a instanceof HTMLInputElement) && !!a.value.trim(); };
  // The ask box's draft (askbox.ts): kept on this Mac as it is typed, put back when Companion starts again, cleared when it
  // is sent. Never kept off the record, and never when it looks like it holds a key or a password.
  const offNow = useRef(false);
  const keepDraft = (text: string) => { try { const d = draftToKeep(text, offNow.current); if (d === null) localStorage.removeItem(DRAFT_KEY); else localStorage.setItem(DRAFT_KEY, d); } catch { /* storage may be unavailable */ } };
  const fitBox = () => { const el = box.current; if (!el) return; el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; };
  // M73 (fluid, item 8): the words in the box for the list under it (palette.ts), and which row is lit.
  const [palText, setPalText] = useState("");
  const [palAt, setPalAt] = useState(0);
  const setBox = (text: string) => { if (!box.current) return; box.current.value = text; fitBox(); keepDraft(text); setPalText(text); setPalAt(0); };
  const clearBox = () => setBox("");
  /** M69: an example chip's words in the box, the cursor at their end, ready to change or send. Never sent from here. */
  const fillBox = (words: string) => { setBox(words); keepDraft(words); setTimeout(() => { const b = box.current; if (!b) return; fitBox(); b.focus(); b.setSelectionRange(words.length, words.length); }, 0); };
  // The zero cost warm up: when Home opens or the box gets the keyboard, the engine reads the Claude binary through so
  // the first task starts sooner (runner/src/warm.ts). Nothing is run or sent. At most once a minute from here.
  const warmedAt = useRef(0);
  const warmSoon = () => { const t = Date.now(); if (t - warmedAt.current < 60_000) return; warmedAt.current = t; void sendQuiet(warmEngine()).catch(() => {}); };
  // VoiceOver hears each new question, the loop card, a finished task and an error once, politely, on one line (a11y.ts),
  // with the tab it is on when that is not the open one (the tab open when it came: Home moves there after). It is Home's
  // only live line for these; the keyboard is never moved for it. The line empties once what it said is gone, so nothing
  // old is left there.
  const tabNow = useRef(home.tab); tabNow.current = home.tab;
  const heard = useRef<string[]>([]), line = useRef<LiveLine>(EMPTY_LINE);
  const [news, setNews] = useState("");
  useEffect(() => { const n = liveLine(line.current, heard.current, m, tabNow.current); heard.current = n.said; line.current = n.line; setNews(n.line.text); }, [m]);
  // When the control with the keyboard goes away (pressed, closed, answered), the keyboard stays near where it was (focus.ts).
  useEffect(() => { const el = root.current; if (!el) return; return keepFocus(el, () => placeEl(tabNow.current)); }, []);
  // The buttons that open a step or a box, so the keyboard goes back to them when it closes.
  const linkId = useId(), undoId = useId(), bisectUndoId = useId(), askId = useId(), checksId = useId();
  const [project, setProject] = useState("");
  // M113 review: a feed line of another project: its notice with Open <project>, and the press to read again once it is open.
  const [feedAway, setFeedAway] = useState<{ project: string; key: string } | null>(null);
  const feedAfterOpen = useRef<{ project: string; key: string } | null>(null);
  // What opening a lesson step's page said, if it could not open it (links.ts); a new step starts with none.
  const [lessonNote, setLessonNote] = useState("");
  useEffect(() => { setLessonNote(""); }, [m.walk?.id, m.walk?.index, m.walk?.variant]);
  // Files into the ask box (attachfiles.ts): dragged onto Home or pasted into the box, read on this Mac, shown as chips that
  // can be removed, and sent only with Start. Kept while Home is closed, not kept on disk, dropped for a new folder.
  const [attached, setAttached] = useState<Attached[]>([]);
  const attachedNow = useRef(attached); attachedNow.current = attached;
  const [attachNotes, setAttachNotes] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  // What was just added or taken away, said politely for VoiceOver (the chips show it to everyone else).
  const [attachSaid, setAttachSaid] = useState("");
  // Reading takes a moment: what it added joins the box as it is when it ends (mergeAdded), so files Start sent or a chip
  // removed meanwhile never come back. Files dropped before a folder change are dropped with it (dropGen).
  const dropGen = useRef(0);
  const addDropped = (files: ArrayLike<FileLike> | null | undefined) => { const list = Array.from(files ?? []); if (!list.length) return; homeDispatch({ type: "pick", tab: "now" }); const before = attachedNow.current; const gen = dropGen.current; void addFiles(before, list, { readDocument: shellReader(invoke), docLimitBytes: docLimitBytes(setting(DOC_LIMIT_KEY)) }).then((r) => { if (gen !== dropGen.current) return; const fresh = r.have.slice(before.length); const next = mergeAdded(before, r.have, attachedNow.current); attachedNow.current = next; setAttached(next); setAttachNotes(r.notes); setAttachSaid(addedLine(fresh.filter((f) => next.includes(f)))); }); };
  const clearAttached = () => { attachedNow.current = []; setAttached([]); setAttachNotes([]); setAttachSaid(""); };
  // What Start sent, kept in memory only until the engine says the task began (askbox.ts sentOutcome). If it says no
  // instead (a file it will not take, no Claude for a picture, something else working, the daily limit), or Stop came
  // before the task began, the words and the files are put back, never over anything typed or added since, so the person
  // can do what the refusal says. A new folder forgets it.
  const sent = useRef<Sent<Attached> | null>(null);
  const putBackSent = () => {
    if (savedStarting.current?.kind === "job") savedStarting.current = null;
    dispatch({ type: "ui.taskSendFailed" });
    const s = sent.current; sent.current = null;
    if (!s) return;
    const r = putBack(s, { text: box.current?.value ?? "", attached: attachedNow.current });
    if (r.attached) { attachedNow.current = r.attached; setAttached(r.attached); }
    // The box comes back first, as the words were sent: ticked, so they are never kept on this Mac, or unticked, as the
    // person chose for them (with the setting on, the send ticked it again).
    if (r.text !== undefined) { offNow.current = !!r.off; setOff(!!r.off); setBox(r.text); }
  };
  const onSentEvent = useRef((_: unknown) => {});
  onSentEvent.current = (payload: unknown) => {
    if (!sent.current) return;
    const o = sentOutcome(payload, AGENT);
    if (o === "started") sent.current = null;
    else if (o === "refused") putBackSent();
  };
  useEffect(() => {
    const off = listen("runner-event", (e) => onSentEvent.current(e.payload));
    return () => { off.then((f) => f()); };
  }, []);
  useEffect(() => { dropGen.current += 1; clearAttached(); sent.current = null; }, [project]);
  // F19: a file dropped on the character or the island. Its choices are also here on Now, where the keyboard reaches them
  // and a trim's times can be typed. A drop on the island, or Trim chosen on the ring, brings Home to Now.
  const drop = useDrop();
  const dropMenu = drop.s.menu;
  useEffect(() => { if (dropMenu?.at === "island") homeDispatch({ type: "pick", tab: "now" }); }, [dropMenu?.id]);
  useEffect(() => {
    const off = listen("drop-trim", () => { drop.d({ type: "trim", open: true }); homeDispatch({ type: "pick", tab: "now" }); });
    return () => { void off.then((f) => f()); };
  }, []);
  // A file dropped on Home outside the drop handling must never be opened in place of Home's page, and neither may a link
  // dropped anywhere but the ask box (blocksDrop); words dragged onto the ask box land there.
  useEffect(() => {
    const stopOpen = (e: DragEvent) => { if (blocksDrop(e.dataTransfer?.types, e.target)) e.preventDefault(); };
    window.addEventListener("dragover", stopOpen);
    window.addEventListener("drop", stopOpen);
    return () => { window.removeEventListener("dragover", stopOpen); window.removeEventListener("drop", stopOpen); };
  }, []);
  // The follow up box's words (FollowUpBox), kept here so hold to talk can fill it. overReceipt: the pointer is over the
  // finished task's receipt (a hover inside Home's own window, nothing else). followShown: the box shows and can be sent.
  const [followText, setFollowText] = useState("");
  // The words of a follow up just sent, kept in memory only until its task begins. If the engine says no instead (that
  // agent is already working, something else works on the project), they come back into the box, as the ask box's do
  // (askbox.ts sentOutcome and putBack), never over anything typed since.
  const followWords = useRef<string | null>(null);
  const followTextNow = useRef(followText); followTextNow.current = followText;
  const onFollowEvent = useRef((_: unknown) => {});
  onFollowEvent.current = (payload: unknown) => {
    if (followWords.current === null) return;
    const o = sentOutcome(payload, AGENT);
    if (o === "started") followWords.current = null;
    else if (o === "refused") { const back = putBack({ prompt: followWords.current, attached: [], off: false }, { text: followTextNow.current, attached: [] }).text; followWords.current = null; if (back !== undefined) setFollowText(back); }
  };
  useEffect(() => {
    const off = listen("runner-event", (e) => onFollowEvent.current(e.payload));
    return () => { off.then((f) => f()); };
  }, []);
  const overReceipt = useRef(false), followShown = useRef(false), followFromVoice = useRef(false);
  // homeShown: Home is on screen (the shell's "opened" and "closed"). keysDown: where spoken words may go, as the talk keys
  // went down (askbox.ts FollowAim), used once when the words come back.
  const homeShown = useRef(false), keysDown = useRef<FollowAim | null>(null);
  const openedAt = useRef(0);   // when Home last opened (M66 fix 15: a waiting card is placed, not scrolled, while it opens)
  const onArrival = useRef<(t: HomeArrival) => void>(() => {});
  // The same as state, for what must follow Home on and off screen (the Prompt help result's keys).
  const [homeOpen, setHomeOpen] = useState(false);
  // M55, adapts to you: the kind of app in front (an editor, an AI coding app, a browser, a terminal or other), all the shell
  // tells Home about it (everyday.rs home_front): as Home opens, and each time it changes. Never its id, name or contents.
  const [frontKind, setFrontKind] = useState<FrontKind | null>(null);
  useEffect(() => {
    const off = listen("front-kind", (e) => { const k = frontKindOf(e.payload); if (k) setFrontKind(k); });
    return () => { void off.then((f) => f()); };
  }, []);
  // M55, smooth motion: a new place fades and rises in, a card that goes folds away, what stays slides to its new place.
  // Nothing with Reduce motion or Less motion, nothing while Home is away, nothing at rest.
  // M66 fix 4: a render where only streamed text changed is not measured; its box keeps its size (homeFlow.ts).
  const modelWas = useRef<typeof m | null>(null);
  const streamOnly = onlyStreamChanged(modelWas.current, m); modelWas.current = m;
  useHomeMotion(root, work, view, home.tab, homeOpen, streamOnly);
  // More on the ring around the character opens Home: the whole list is on Now.
  useEffect(() => { if (homeOpen && dropMenu?.at === "dock") homeDispatch({ type: "pick", tab: "now" }); }, [homeOpen, dropMenu?.id]);
  // The search in What I did, kept while the person moves between tabs; a new folder starts with none.
  const [historyQ, setHistoryQ] = useState<HistoryQuery>(NO_FILTER);
  useEffect(() => { setHistoryQ(NO_FILTER); }, [project]);
  // What changed after an update (whatsnew.ts): worked out once when the page starts, then shown on Now until closed. The
  // version counts as seen once Home has been open with it showing, or it was closed, so it shows once. Kept on this Mac only.
  const [changes, setChanges] = useState<{ show: Release[]; remember: string } | null>(null);
  const changesNow = useRef(changes); changesNow.current = changes;
  const rememberVersion = (v: string) => { try { localStorage.setItem(SEEN_VERSION_KEY, v); } catch { /* storage may be unavailable */ } };
  useEffect(() => {
    // Read as the page starts: a first run finished later on is a first install, not an update from an older version.
    const usedBefore = (() => { try { return localStorage.getItem("companion.onboarded") === "1"; } catch { return false; } })();
    void invoke("update_status").then((v) => {
      let seen: string | null = null;
      try { seen = localStorage.getItem(SEEN_VERSION_KEY); } catch { /* storage may be unavailable */ }
      const w = whatsNew(seen, String((v as { version?: unknown } | null)?.version ?? ""), undefined, { usedBefore });
      if (w.show.length && w.remember) setChanges({ show: w.show, remember: w.remember });
      else if (w.remember) rememberVersion(w.remember);
    }).catch(() => {});
  }, []);
  const [draft, setDraft] = useState<string[]>([]);
  const [off, setOff] = useState(false);
  // Start every task off the record (task.offRecordByDefault): the box follows the setting as it arrives or changes, and
  // goes back to it after each send, but never unticks itself while words are in it (memorySettings.ts offBoxAfter), so
  // words typed off the record are never kept because the setting changed. What off the record keeps (nothing) never changes.
  const offDefault = useSetting("task.offRecordByDefault") === true;
  useEffect(() => { setOff((ticked) => offBoxAfter(ticked, box.current?.value ?? "", offDefault)); }, [offDefault]);
  // Turning off the record on drops the kept draft at once; turning it off again keeps what is in the box. Not at start,
  // so the draft from last time is not dropped before it is put back.
  const offWas = useRef(false);
  useEffect(() => { offNow.current = off; if (off === offWas.current) return; offWas.current = off; keepDraft(box.current?.value ?? ""); }, [off]);
  // The first run: shown until finished, remembered only on this Mac.
  const [onboarded, setOnboarded] = useState(() => { try { return localStorage.getItem("companion.onboarded") === "1"; } catch { return true; } });
  // The water's colour, Home's theme (M19) and the other look choices (M51) chosen in Settings. The first run is always
  // Graphite (the audit, item 4): it comes before any choice, and White or Black would break its own dark tokens.
  // The first run takes the theme too (the review, 2 Nov 2026): a new person gets Black, the usual, and Home after it is the same place.
  useLook({ choices: true });
  useEffect(() => {
    if (!onboarded || !box.current) return;
    let kept = "";
    try { kept = localStorage.getItem(DRAFT_KEY) ?? ""; } catch { /* storage may be unavailable */ }
    if (kept && !box.current.value) { box.current.value = kept; fitBox(); }
  }, [onboarded]);
  // Show the first run again (Settings, firstRunAgain.ts): from Home's own Settings (an event) or the Settings window (the
  // storage event), the first run comes back here.
  useEffect(() => {
    const again = () => { if (!onboardedNow()) setOnboarded(false); };
    window.addEventListener(AGAIN_EVENT, again);
    window.addEventListener("storage", again);
    return () => { window.removeEventListener(AGAIN_EVENT, again); window.removeEventListener("storage", again); };
  }, []);
  // A new person sees Home open by itself at launch (first_run_open: once, without the keyboard), so they never have to
  // guess that the notch is where it lives.
  useEffect(() => { if (!onboarded) void invoke("first_run_open").catch(() => {}); }, []);
  // The tour on Learn: the recorded first run, played again only when pressed.
  const [tour, setTour] = useState(false);
  const finishOnboarding = () => { try { localStorage.setItem("companion.onboarded", "1"); } catch { /* storage may be unavailable */ } setOnboarded(true); };
  // The "remembered" toast stays after the last new line for as long as the person chose (memory.toastSeconds, ten seconds
  // usually), or until it is closed.
  useEffect(() => {
    if (!m.toast) return;
    const ms = toastMs();
    if (ms === null) return;
    const t = setTimeout(() => dispatch({ type: "ui.toastClear" }), ms);
    return () => clearTimeout(t);
  }, [m.toast?.lines.length]);
  useEffect(() => { setDraft(m.plan?.steps ?? []); }, [m.plan]);
  // The files went back after the last task (an Undo here, from the timeline or of one task), so its picture, Show me what
  // changed and the turn are not about what is in the files (M45). Put my fix back on a turn is not an Undo.
  // QA1: once the fix is brought back its files are the fix's again, so the result no longer reads as put back.
  const undone = (receiptUndone(m.receipt) && !m.receipt?.back) || (m.undo?.stage === "done" && !m.undo.back);
  const keepsMine = useSetting("undo.protectMyEdits") !== false;
  // M77: the week's count on Now and in History (read on every render, never behind a condition).
  const weekOn = useSetting("history.thisWeek") !== false;
  // M83: the AI tools connected in this project (donesignal.state), asked once per project, for the status strip.
  const doneTools = useDoneState(project);
  // M66 fix 17: a proven result lands once, the first time it is seen on Now (homeFlow.ts Landing), for long enough to
  // play; after that, and on any return to it, it is simply there.
  const landing = useRef(new Landing()), landedAt = useRef<{ id: string; at: number } | null>(null);
  // M66 (the shortlist, item 1): Fix it from a chip asks first, then runs as a checked task with its own safety copy.
  const [chipFixAsk, setChipFixAsk] = useState(false);
  // M58: the stuck card's Go back to the last working version asks first; once the files are back there (the engine says
  // so, lastWorking), Look deeper plans the next step from that version, on the yes the person already gave.
  const [stuckBack, setStuckBack] = useState(false);
  const backPlans = useRef(false);
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; lastWorking?: boolean; project?: string } | null;
      const here = projectRef.current;
      const step = backPlanStep(backPlans.current, ev, here);
      backPlans.current = step.armed;
      if (step.plan) { dispatch({ type: "app.notice", message: S.fix.backDone }); void send(diagnose(here)); }
    });
    return () => { off.then((f) => f()); };
  }, []);
  // Every Stop on this card: a Go back that was asked for is called off too, so no Look deeper starts after it.
  const stopNow = () => { backPlans.current = false; return send(stopAgent()); };
  useEffect(() => { setChipFixAsk(false); }, [m.receipt?.checkpoint]);
  const routinesOn = useSetting("watch.on") === true;
  // The browser check's one time download: ask the engine whether it is set up (or downloading) whenever it is up.
  const bv = browserView(m);
  useEffect(() => { if (m.runnerUp) void sendQuiet(checkBrowser()).catch(() => {}); }, [m.runnerUp]);
  const getTheBrowser = () => {
    if (bv?.busy) return;   // a second press while it downloads does nothing
    dispatch({ type: "ui.browserInstallAsked" });
    void sendQuiet(getBrowser()).catch(() => dispatch({ type: "browser.install", stage: "failed", detail: S.browserFailed }));
  };
  useEffect(() => { dispatch({ type: "ui.undoClosed" }); }, [m.receipt?.checkpoint]);
  // A question that was not answered in time is dropped from the card, because the engine has already refused it.
  useEffect(() => {
    if (!m.approvals.length) return;
    const t = setInterval(() => dispatch({ type: "ui.approvalsExpire", now: Date.now() }), 5000);
    return () => clearInterval(t);
  }, [m.approvals.length]);
  // A question that needs the person takes the keyboard only when Home has it and nothing in Home does (focus.ts
  // takeIfLost), never off a control the person is on, and then onto its safe choice (Don't allow, No, Stop here: data-safe),
  // so a key pressed for something else can never say yes to it (rule 13). Its words are said on Home's live line either way.
  const urgent = useRef<HTMLDivElement>(null);
  const urgentKey = m.approvals[0]?.id ?? (m.agentsAsk ? "agents" : m.stuck ? "stuck" : m.costPause ? "cost" : m.signIn ? `signIn:${m.signIn.stage}` : m.paused ? "paused" : m.plan ? "plan" : "");
  useEffect(() => {
    if (!urgentKey) return;
    takeIfLost(() => urgent.current?.querySelector<HTMLElement>("[data-safe]") ?? urgent.current?.querySelector<HTMLElement>("input, button"));
  }, [urgentKey, home.needKey]);

  const [recent, setRecent] = useState<string[]>([]);
  const [folderNote, setFolderNote] = useState("");
  // The folder was changed while Companion runs (not the one it started with): only then does an opened practice copy run
  // Find again by itself, so nothing is checked at launch without a press.
  const switched = useRef(false);
  const loadRecent = () => void invoke("list_projects").then((l) => setRecent(Array.isArray(l) ? (l as string[]) : []));
  useEffect(() => { void invoke("get_project").then((p) => { setProject(String(p ?? "")); dispatch({ type: "ui.folderShown", project: String(p ?? "") }); }); loadRecent(); }, []);
  useEffect(() => {
    const off = listen("project-changed", (e) => { switched.current = true; setProject(String(e.payload ?? "")); dispatch({ type: "ui.projectChanged", project: String(e.payload ?? "") }); setFolderNote(""); loadRecent(); });
    return () => { off.then((f) => f()); };
  }, []);
  // The practice projects (practice.ts): each copied into a new folder in the home folder, chosen as the project, and
  // followed step by step. The shell keeps which were started, found and done (practice.json), for the list on Learn.
  const [practiceRec, setPracticeRec] = useState<PracticeRecord>(NO_RECORD);
  const [practiceNote, setPracticeNote] = useState("");
  const loadPractice = () => void invoke("practice_list").then((v) => setPracticeRec(recordFrom(v))).catch(() => {});
  useEffect(loadPractice, [project]);
  const practiceBusy = useRef(false);   // one copy per press
  // M72 (the walkthrough, item 5): the practice being opened, so the press answers where it was made until its copy is ready.
  const [practiceOpening, setPracticeOpening] = useState<string | null>(null);
  const practiceAction = (run: () => Promise<unknown>, id: string | null = null) => {
    if (practiceBusy.current) return;
    practiceBusy.current = true; setPracticeNote("");
    if (id) setPracticeOpening(id);
    void run().catch((e) => { if (String(e)) setPracticeNote(String(e)); }).finally(() => { practiceBusy.current = false; setPracticeOpening(null); loadPractice(); });
  };
  // The folder in use before a practice (never a practice copy), for Back to my project.
  const before = () => (project && !copyOf(practiceRec, project) ? project : nowModel.current.practice?.previous);
  const beginPractice = (id: string) => {
    const e = practiceOf(id);
    homeDispatch({ type: "pick", tab: "learn" });
    if (!e) return;
    // A practice whose copy is still there (Next on one left half way, say) opens that copy: a second copy would be lost to
    // the record, which keeps one per practice (the shell refuses one too).
    if (startOrOpen(practiceRec, id) === "open") { continuePractice(id); return; }
    // A practice opens its own folder, so never while something works on the project (it would switch it under the work).
    if (!canStart(workingOn(nowModel.current), e, nowModel.current.doctor)) { setPracticeNote(workingOn(nowModel.current) ? S.practiceBusy : S.practiceNodeLine(nodeMissing(nowModel.current.doctor)?.fix ?? "")); return; }
    const previous = before();
    practiceAction(() => invoke("create_practice", { which: id }).then((p) => dispatch({ type: "ui.practiceStarted", project: String(p), kind: id, ...(previous ? { previous } : {}) })), id);
  };
  // Continue: the recorded copy opens as the project; the practice comes back and Find runs again (resume, below). When that
  // copy is already the project (its panel was closed), opening the same folder again changes nothing, so it comes back here.
  const continuePractice = (id: string) => {
    homeDispatch({ type: "pick", tab: "learn" });
    if (workingOn(nowModel.current)) { setPracticeNote(S.practiceBusy); return; }
    if (project && copyOf(practiceRec, project) === id) { resumedKey.current = ""; dispatch({ type: "ui.practiceStarted", project, kind: id, resumed: true }); return; }
    practiceAction(() => invoke("open_practice", { which: id }), id);
  };
  // Start over (asked first): the old copy to the Trash, a fresh copy in a new folder. The fresh copy opens as the project,
  // so, like Start, never while something works.
  const restartPractice = (id: string) => {
    if (workingOn(nowModel.current)) { setPracticeNote(S.practiceBusy); return; }
    const previous = before();
    practiceAction(() => invoke("restart_practice", { which: id, busy: workingOn(nowModel.current) }).then((v) => {
      const r = v as { path?: string; keptOld?: string | null };
      dispatch({ type: "ui.practiceStarted", project: String(r.path ?? ""), kind: id, ...(previous ? { previous } : {}) });
      if (r.keptOld) setPracticeNote(S.practiceKeptOld(r.keptOld.split("/").filter(Boolean).at(-1) ?? r.keptOld));
    }));
  };
  // Remove my copy (asked first): to the Trash, and out of the recent folders.
  // The copy that was open goes back to the folder used before it (else the newest folder of the person's own), so Home is not
  // left with no folder at all.
  const removePractice = (id: string) => practiceAction(() => invoke("remove_practice", { which: id, busy: workingOn(nowModel.current) }).then((n) => {
    const open = nowModel.current.practice;
    if (open?.kind === id) {
      const to = backTo(open.previous, recent, practiceRec);
      dispatch({ type: "ui.practiceClosed" });
      if (to) openFolder(to);
    }
    setPracticeNote(S.practiceRemoved(String(n)));
    loadRecent();
  }));
  // A recorded copy opened again (Continue, or the recent folders): its practice comes back and Find runs again to see where
  // it is, instead of trusting the record. At launch it comes back too, and waits for Find to be pressed. Once per visit to
  // the folder (practice.ts resumeOnOpen): the record is read again after every action, so a closed practice stays closed.
  const resumeSeen = useRef("");   // the folder whose practice this visit already brought back (or found open)
  useEffect(() => { resumeSeen.current = ""; resumedKey.current = ""; }, [project]);
  useEffect(() => {
    const r = resumeOnOpen(project, practiceRec, nowModel.current.practice, resumeSeen.current);
    resumeSeen.current = r.seen;
    if (r.resume) dispatch({ type: "ui.practiceStarted", project, kind: r.resume, resumed: true });
  }, [project, practiceRec]);
  // Find for the practice: the key's own check, or for the open table the check before going live (the files only).
  const practiceFind = () => {
    const e = practiceOf(nowModel.current.practice?.kind);
    if (!e || !project) return;
    // Round 1: never a second check while one runs (a second problem.find was refused and cancelled the first one's panel).
    const now = nowModel.current;
    if (stopCan(now) || now.point?.stage === "checking" || now.practice?.pretend === "writing") return;
    if (e.find === "gate") { void send(checkShip(project)); return; }
    // M58 (feature 9): the key practice's pretend AI changes a file, then the review looks at once (no model, no cost).
    if (e.find === "review") { pressed(); dispatch({ type: "ui.practiceKeyWrite" }); void sendQuiet(practiceKey(project, "write")).catch((err) => dispatch({ type: "ui.practiceKeyRefused", reason: refusalNotice(err) })); return; }
    // The check is Point at the problem (Flow): with Flow off nothing is sent and the panel never waits on it.
    if (!toolOn("findProblem")) return;
    pressed(); dispatch({ type: "ui.findProblem" }); void sendOrExplain(findProblem(project), () => dispatch({ type: "ui.pointClosed" }));
  };
  // The practice's own fix (Fix it with me on Learn, and Point at the problem's Fix it in a practice copy): one small checked
  // task named for its practice. Like the Point panel's own Fix it, it takes the ring off and closes that panel.
  const practiceFix = (pr: Practice) => {
    // M58 (feature 9): the key practice's fix is a fixed move with no model: the key to .env.local, a safety copy first. The
    // review's card for this change closes, since the practice panel now carries it (its result and Undo).
    if (practiceOf(pr.kind)?.fix === "fixed") {
      pressed(); dispatch({ type: "ui.undoClosed" }); dispatch({ type: "ui.practiceKeyFix" });
      const r = nowModel.current.review;
      if (r && project === pr.project) { dispatch({ type: "ui.reviewDismissed", batch: r.batch }); void sendQuiet(reviewDismiss(pr.project, r.batch)).catch(() => {}); }
      void sendQuiet(practiceKey(pr.project, "fix")).catch((err) => dispatch({ type: "ui.practiceKeyRefused", reason: refusalNotice(err) }));
      return;
    }
    // The fix is a task (Flow): with Flow off nothing is sent and the panel never waits on it.
    if (!toolOn("drive")) return;
    pressed(); void invoke("showme_clear"); dispatch({ type: "ui.pointClosed" }); dispatch({ type: "ui.undoClosed" }); dispatch({ type: "ui.practiceFixing" });
    void sendOrExplain(fixFound(pr.project, { label: pr.label, detail: pr.where?.message ?? pr.why, problem: pr.problem }, { practice: pr.kind }), () => dispatch({ type: "ui.practiceFixRefused" }));
  };
  const resumedKey = useRef("");
  const quietFind = useRef("");   // the project whose next Find answer is not pointed at (a copy opened again)
  useEffect(() => {
    const pr = m.practice;
    // M66 fix 16: a copy opened for the first time is checked once too (it said Not checked yet), quietly, like one opened
    // again: Home and the notch then say how it really is (homeFlow.ts checksOnOpen).
    if (!pr || !checksOnOpen({ practice: pr, project, busy: isBusy(m), switched: switched.current, seen: resumedKey.current })) return;
    resumedKey.current = pr.project;
    // Only the key's checks answer with problem.found; the open table's check before going live never points at all.
    if (practiceOf(pr.kind)?.find === "checks") quietFind.current = pr.project;
    // M58: the key practice's pretend AI writes only on the person's press, never when the copy opens.
    if (practiceOf(pr.kind)?.find === "review") return;
    practiceFind();
  }, [m.practice?.project, m.practice?.stage, m.practice?.resumed, project]);
  // After its lesson or its fix: the practice's own checks again, so done is proven, not assumed.
  useEffect(() => {
    const pr = m.practice, e = practiceOf(pr?.kind);
    if (pr?.stage !== "proving" || pr.project !== project || !e) return;
    if (e.prove === "gate") void send(checkShip(project));
    else if (!toolOn("findProblem")) dispatch({ type: "ui.practiceStopProving" });   // Flow was switched off: the checks cannot run, and the panel says so
    else { pressed(); dispatch({ type: "ui.findProblem" }); void sendOrExplain(findProblem(project), () => dispatch({ type: "ui.practiceStopProving" })); }
  }, [m.practice?.stage]);
  // Each stage counts once in the beta numbers (only if they are on), and found and done go in the shell's record.
  // M95, the light tutor: its switch, and the practices told to it this session (so none is sent twice).
  const tutorOn = useSetting("tutor.on") !== false;
  const tutorSent = useRef(new Set<string>());
  const practiceWas = useRef<Practice | null>(null);
  useEffect(() => {
    const was = practiceWas.current, now = m.practice;
    practiceWas.current = now;
    for (const n of practiceNotes(was, now)) count(n);
    const mark = markFor(was, now);
    if (mark && now) void invoke("practice_mark", { which: now.kind, stage: mark }).then(loadPractice).catch(() => {});
    // M95: a practice finished is something the person learned (the engine keeps it once, only with the tutor on).
    if (mark === "done" && now && tutorOn && toolOn("tutor")) { tutorSent.current.add(now.kind); void sendQuiet(tutorPractice(now.project, now.kind)); }
  }, [m.practice]);
  // M95: practices the record says are done that the tutor has not kept yet (finished before this version): told once.
  useEffect(() => {
    if (!project || !toolOn("tutor")) return;
    for (const id of practiceNotesDue(m.learned ?? null, practiceRec, tutorSent.current)) { tutorSent.current.add(id); void sendQuiet(tutorPractice(project, id)); }
  }, [m.learned, practiceRec, project]);
  // The switch changed while Learn was open: ask again, so the list shows or hides at once.
  useEffect(() => { if (home.tab === "learn" && toolOn("tutor")) void sendQuiet(tutorList()); }, [tutorOn]);
  // M95: Practise next from a check question answered with a different reason leads the practice list (one suggestion).
  const tutorMissed = (l: Learned | null, rows: ReturnType<typeof listRows>) => {
    const s = l?.on ? missedLead(l.signals, rows.map((r) => ({ id: r.entry.id, state: r.state, needsNode: r.needsNode }))) : null;
    return s ? { id: s.id, why: s.why, notThis: () => void sendQuiet(tutorForget(s.forget, "missed")) } : null;
  };
  tutorAnswer.note = (checkpoint, right) => { if (tutorOn && project && toolOn("tutor")) void sendQuiet(tutorCheck(project, checkpoint, right)); };
  // Not a hook (M59, the rules of hooks lint): it asks the shell to open a folder, from presses and events.
  const openFolder = (path: string) => void invoke("use_project", { path }).catch((e) => setFolderNote(failNote(e, "folder")));
  const pickFolder = () => void invoke("pick_project").catch((e) => { if (String(e)) setFolderNote(failNote(e, "folder")); });
  // About this project: asked each time a folder is opened (reads files only).
  useEffect(() => { if (project) void sendQuiet(inspectProject(project)); }, [project]);
  // Opened from a link: once it is copied, it becomes the project folder.
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; ok?: boolean; path?: string };
      if (ev.type === "project.cloned") { setCopying(false); if (ev.ok && ev.path) openFolder(ev.path); }
    });
    return () => { off.then((f) => f()); };
  }, []);
  // Show me's answer as it plays (sequence.ts): its steps still to come and its one line still waiting to be said. Closing
  // the card, holding to talk, Point at the problem, Stop and a new question all hush it.
  const player = useRef(answerPlayer());
  // The newest version of functions the listeners set up once call (their own closures would be stale).
  const latest = useRef<{ lookEveryday: () => void; find: (payload: unknown) => void }>({ lookEveryday: () => {}, find: () => {} });
  // An everyday stuck moment (everyday.ts): whether the key works in any app, and the why shown after its fix.
  const everydayOn = useSetting("point.everyday") !== false;
  const ed = m.everyday;
  const whySetting = useSetting("point.everydayWhy");
  const everydayWhy = ed ? whyShown(ed, whySetting) : null;
  useEffect(() => {
    const off = listen("hush", () => player.current.hush());   // the card closed, or the hold to talk keys went down
    return () => { off.then((f) => f()); };
  }, []);
  // Spoken replies: only if turned on, one line per thing shown, and never for anything the person did not ask for.
  // When the question was asked by voice (hold to talk) and Answer out loud is on, its answer is said whole when short
  // (speech.ts speakWhen). Every line goes through sayIt; when the Mac's sound is off nothing is said and the card says so once.
  const voiceAsked = useRef<VoiceQuestion>(null);   // the last question sent by voice, what it asked for and when (null: typed or pressed)
  const fromVoice = useRef(false);    // the box holds words that came from hold to talk
  const sayIt = (text: string, whole: boolean) => void invoke("speak", { text, whole, rest: S.speakRest }).then((r) => { const n = spokenNote(r); if (n) dispatch({ type: "app.notice", message: n }); }).catch(() => {});
  const answersVoice = (key: string) => lineByVoice(voiceAsked.current, key, Date.now());
  const saidKey = useRef("");
  const spoken = lineFor({ walk: m.walk, showme: m.showme }, keys, setting("point.pace"), setting("talk.shortSteps"));
  useEffect(() => {
    if (!spoken || spoken.key === saidKey.current) return;
    const when = speakWhen({ speech: speechOn(), replies: repliesOn(), byVoice: answersVoice(spoken.key) });
    if (!when.say) return;
    saidKey.current = spoken.key;
    // Say steps short (talk.shortSteps) gives Speak to me the step without its explanation; an answer said whole is all of it.
    const text = wordsToSay(spoken, when);
    // A step of a multi step answer is said when its pointer lands; if something else comes first, it is not said late.
    if (!spoken.delayMs) { sayIt(text, when.whole); return; }
    player.current.sayLater(() => sayIt(text, when.whole), spoken.delayMs);
    return () => player.current.cancelLine();
  }, [spoken?.key]);
  // The answer to a question asked by voice (a research answer, a finished task's result), said once, whole when short:
  // only the answer that is new on the card, and only of the kind that was asked (speech.ts newReply, askedByVoice).
  const seenReplies = useRef(new Set<string>());
  const replyKeys = repliesIn(m, project).map((r) => r.key).join("|");
  useEffect(() => {
    const all = repliesIn(m, project);
    const r = newReply(all, seenReplies.current);
    for (const x of all) seenReplies.current.add(x.key);
    if (!r || !repliesOn() || !askedByVoice(voiceAsked.current, r.kind, Date.now())) return;
    voiceAsked.current = null;   // one answer per question
    alsoSaid.current.add(r.key);   // said whole as the answer: not again as a short line
    sayIt(r.text, true);
  }, [replyKeys]);
  // Also say out loud (speak.alsoSay, nothing unless chosen): with Speak to me on, a short fixed line when something needs
  // the person or a task ends, each once. Runs after the answer above, so an answer said whole is not said again. What was
  // already on Home when Speak to me was off is never said late.
  const alsoSaid = useRef(new Set<string>());
  const also = alsoSayLines(m, project, (setting("speak.alsoSay") as string[] | undefined) ?? []);
  const alsoKeys = also.map((l) => l.key).join("|");
  useEffect(() => {
    if (!speechOn()) { for (const l of also) alsoSaid.current.add(l.key); return; }
    const fresh = also.filter((l) => !alsoSaid.current.has(l.key));
    for (const l of also) alsoSaid.current.add(l.key);
    if (fresh.length) sayIt(fresh[0].text, false);
  }, [alsoKeys]);
  // M88 (d): spoken status (speak.status, no moment chosen as usual): with voice on, one short fixed line for each moment
  // chosen, said once, through sayIt (the shell stays quiet during calls and shows the words while it speaks). After Stop
  // everything, nothing already on Home is said late. A fix already said by Also say out loud is not said twice.
  const statusState = useRef<StatusState>({ said: new Set<string>(), ctx: "" });
  const statusNow = useRef<StatusLine[]>([]);
  const statusHushed = useRef(false);
  const statusList = statusLines(m, project, setting("speak.status"));
  statusNow.current = statusList;
  const statusKeys = statusList.map((l) => l.key).join("|");
  // Choosing a moment or opening another project says nothing already on Home (statusStep): only what comes after.
  const statusCtx = statusContext(project, setting("speak.status"));
  useEffect(() => {
    const quiet = !toolOn("speak") || statusHushed.current;
    statusHushed.current = false;
    const n = statusStep(statusList, statusState.current, statusCtx, quiet);
    statusState.current = n.state;
    const alsoSaidIt = speechOn() && ((setting("speak.alsoSay") as string[] | undefined) ?? []).includes("taskDone");
    // Every new line, in order, as one utterance (a new utterance cuts off the one before).
    const words = n.say.filter((l) => !(l.moment === "fixPassed" && alsoSaidIt)).map((l) => l.text).join(" ");
    if (words) sayIt(words, false);
  }, [statusKeys, statusCtx]);
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      if ((e.payload as { type?: string } | null)?.type !== "app.stop_everything") return;
      statusHushed.current = true;
      statusState.current = { ...statusState.current, said: new Set(statusNow.current.map((l) => l.key)) };
    });
    return () => { off.then((f) => f()); };
  }, []);
  // Another project: its answers are numbered and named on their own (its first task ends with cp_0001 again), and a
  // question asked by voice about the old project is not answered by anything in the new one.
  useEffect(() => {
    const off = listen("project-changed", () => { seenReplies.current.clear(); voiceAsked.current = null; });
    return () => { off.then((f) => f()); };
  }, []);
  // A question sent from the box counts as asked by voice when the box still held words from hold to talk.
  const sentFromBox = (kind: AskKind) => { voiceAsked.current = fromVoice.current ? { kind, at: Date.now() } : null; fromVoice.current = false; };
  // A Show me asked by voice keeps to its own request and ends with its answer (speech.ts followVoiceShowMe), so no other
  // line that shows meanwhile (Point at the problem, a hint, a window that changed) is ever said as its answer.
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string } | null;
      if (ev?.type === "app.showme" || ev?.type === "assist.error") voiceAsked.current = followVoiceShowMe(voiceAsked.current, ev);
    });
    return () => { off.then((f) => f()); };
  }, []);
  // Pressed, not asked by voice: whatever answer comes next is not said as the answer to an earlier spoken question.
  const pressed = () => { voiceAsked.current = null; };
  // The speed picked in Settings, for Show me's timing (Settings notes every change); only the saved number is read here.
  useEffect(() => { void invoke("voice_speed").then((x) => noteSpeed(voiceSettingsFrom({ speed: x }))).catch(() => {}); }, []);
  // The daily update check: only looks, never installs. Off if the person turned it off or updates are not set up.
  useEffect(() => {
    let last: number | null = null;
    try { const v = localStorage.getItem("companion.updateChecked"); last = v ? Number(v) : null; } catch { /* storage may be unavailable */ }
    // The switch is read once the shell has said what is in force (settingsStore.ts), never from an old copy.
    void settingsReady().then(() => invoke("update_status")).then((v) => {
      const enabled = setting("updates.daily") === true;
      if (!autoCheckDue({ configured: !!(v as { configured?: boolean } | undefined)?.configured, enabled, lastMs: last, nowMs: Date.now() })) return;
      return invoke("check_update").then((r) => {
        try { localStorage.setItem("companion.updateChecked", String(Date.now())); } catch { /* storage may be unavailable */ }   // a failed or offline check is tried again next time
        const f = r as { available?: boolean; version?: string; notes?: string };
        // Home's notice and the island's status come from the shell's "update-ready", sent by the check itself.
        if (f.available) found.update = { stage: "found", version: f.version ?? "", notes: f.notes ?? "" };
      });
    }).catch(() => {});
  }, []);
  // Draw it for me: ask why it broke; when the diagram comes back it is laid out here and drawn on the screen.
  const asked = useRef(false);
  const askedId = useRef("");
  useEffect(() => { if (!m.diagram) asked.current = false; }, [m.diagram]);
  const drawIt = (question: string, problem?: { kind?: string; file?: string; line?: number; message?: string }) => {
    if (!projectRef.current || asked.current || !toolOn("drawIt")) return;
    // M33: with no problem on screen, Draw it draws a picture of the question (HeyClicky style); with one, the diagram.
    const cmd = askDiagram(projectRef.current, question, problem, problem ? undefined : "sketch");
    asked.current = true; askedId.current = (cmd as { id: string }).id; dispatch({ type: "ui.diagramAsked", ask: (cmd as { id: string }).id, project: projectRef.current });
    void sendOrExplain(cmd, () => { asked.current = false; dispatch({ type: "ui.diagramClosed" }); });
  };
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; made?: boolean; project?: string; ask?: string; diagram?: any };
      if (ev.type !== "diagram.ready" || !asked.current) return;
      // An answer to an earlier ask (before Stop, or before the project changed) is not this ask's answer.
      if (ev.ask && ev.ask !== askedId.current) return;
      asked.current = false;
      if (ev.made && (ev as { sketch?: unknown }).sketch && ev.project === projectRef.current) {
        void invoke("show_diagram", { diagram: { sketch: (ev as { sketch: unknown }).sketch } }).catch((err) => dispatch({ type: "ui.diagramFailed", reason: String(err) === "busy" ? "Something else is pointing at the screen right now. Try again in a moment." : "I could not show that on your screen. Try again." }));
        return;
      }
      if (ev.made && ev.diagram && ev.project === projectRef.current) {
        const laid = layoutDiagram(ev.diagram, 720);
        void invoke("show_diagram", { diagram: { ...laid, caption: ev.diagram.caption, reason: ev.diagram.broken.reason } }).catch((err) => dispatch({ type: "ui.diagramFailed", reason: String(err) === "busy" ? "Something else is pointing at the screen right now. Try again in a moment." : "I could not show that on your screen. Try again." }));
      }
    });
    return () => { off.then((f) => f()); };
  }, []);
  const [link, setLink] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  // Open from a link is chosen in the project menu (a press of the person's own), so its field takes the keyboard as it appears.
  const focusOnShow = useRef((el: HTMLInputElement | null) => { el?.focus(); }).current;
  const [copying, setCopying] = useState(false);
  const openLink = () => { const u = link.trim(); if (!u || copying) return; dispatch({ type: "ui.cloneNoteClosed" }); void invoke("clone_project", { url: u }).then(() => { setLinkOpen(false); setLink(""); setCopying(true); }).catch((e) => { if (String(e)) setFolderNote(String(e)); }); };
  // The same Open from a link, from the first run's Your project (M49): it says its own note there, so it only throws.
  const cloneLink = (u: string) => { dispatch({ type: "ui.cloneNoteClosed" }); return invoke("clone_project", { url: u }).then(() => { setCopying(true); }); };
  // The first run's first check of the real project (M49): the free check with a safety copy first and installs set to ask.
  // `fresh`: an error or notice from before this press is not this check's reason (the first run shows only this one's).
  const firstCheck = () => { pressed(); dispatch({ type: "ui.findProblem", fresh: true }); void sendOrExplain(findProblem(project, true), () => dispatch({ type: "ui.pointClosed" })); };
  const answerFromFirstRun = (approval: string, allow: boolean) => { void send(answerApproval(approval, allow)); dispatch({ type: "ui.approvalAnswered", approval }); };
  // The timeline: ask when the project is known, and again whenever a task ends.
  useEffect(() => { if (project) void sendQuiet(listTasks(project)); }, [project, m.receipt, m.review?.batch]);
  // QA1: also once an Undo or a Bring back finishes, so History's row says it (and offers Bring back) with no receipt open.
  const undoEnded = m.undo?.stage === "done" ? m.undo.checkpoint : "";
  useEffect(() => { if (project && undoEnded) void sendQuiet(listTasks(project)); }, [undoEnded]);
  // M89: the jobs saved for after the reset in this project, asked when the project opens (and when the engine is back).
  useEffect(() => { if (project && m.runnerUp) void sendQuiet(listSavedJobs(project)).catch(() => {}); }, [project, m.runnerUp]);
  // M85 review: and when the person's own tool was just told to ask first, so the ask lands in Today and History at once.
  useEffect(() => { if (project && m.guardAsked) void sendQuiet(listTasks(project)); }, [m.guardAsked?.at]);
  // M85 review: the ask's notice on Now goes by itself after ASKED_NOTICE_MS (the person answers in their own tool, which
  // Squibby never hears), and only if it is still the one shown.
  useEffect(() => {
    const a = m.guardAsked;
    if (!a || m.notice !== askedNoticeOf(a)) return;
    const said = m.notice;
    const id = setTimeout(() => dispatch({ type: "ui.noticeExpired", notice: said }), Math.max(0, a.at + ASKED_NOTICE_MS - Date.now()));
    return () => clearTimeout(id);
  }, [m.guardAsked, m.notice]);
  // The M103 review: Now's notice for a read of saved logins, drawn in its parts while it is the one shown.
  const loginNotice = m.guardAsked && m.notice === askedNoticeOf(m.guardAsked) ? askedNoticeParts(m.guardAsked) : null;
  // Coming back to the front after editing elsewhere: the list (and whether the files changed since the last check, must
  // fix 11) is asked again, so Home never says the project works over edits nobody checked. Home is a non activating panel
  // (rule 9), so "focus" may never fire: it also asks when the pointer comes onto it, at most once every SINCE_ASK_MS, and
  // each time Home opens (the "opened" listener below).
  useEffect(() => {
    if (!project) return;
    const SINCE_ASK_MS = 3000;
    let last = 0;
    const again = () => { const t = Date.now(); if (t - last < SINCE_ASK_MS) return; last = t; void sendQuiet(listTasks(project)); };
    window.addEventListener("focus", again);
    window.addEventListener("pointerenter", again);
    return () => { window.removeEventListener("focus", again); window.removeEventListener("pointerenter", again); };
  }, [project]);
  // The project's watches (F21): asked for whenever the folder is known or changes, and when Flow is switched back on.
  const watchOn = groups.on("watch");
  useEffect(() => { if (project && watchOn) void sendQuiet(watchList(project)); }, [project, watchOn]);
  // Fix it on a failed watch: the evidence was asked for on the person's press (model.ts only keeps evidence that was asked
  // for), and the ordinary task starts once with it. Nothing starts by itself.
  const fixing = m.watchFix;
  useEffect(() => {
    if (!fixing) return;
    dispatch({ type: "ui.watchFixUsed" });
    if (fixing.project !== projectRef.current || !toolOn("drive")) return;
    dispatch({ type: "ui.undoClosed" });
    homeDispatch({ type: "pick", tab: "now" });
    void sendQuiet(fixWatch(fixing.project, fixWhat(fixing.kind, fixing.target), fixing.text)).catch(explainRefusal);
  }, [fixing]);
  // The Watch list's buttons (F21). Each is a press; Fix it only asks for the evidence, and the task starts when it comes.
  const watchHandlers = {
    onAdd: (kind: WatchKind, schedule: string, target: string) => { if (project) void sendOrExplain(watchAdd(project, kind, schedule, target)); },
    onCheck: (w: WatchView) => { if (project) void sendOrExplain(watchCheck(project, w.watch)); },
    onPause: (w: WatchView, paused: boolean) => { if (project) void sendOrExplain(watchPause(project, w.watch, paused)); },
    onRemove: (w: WatchView) => { if (project) void sendOrExplain(watchRemove(project, w.watch)); },
    onFix: (w: WatchView) => {
      if (!project) return;
      if (!toolOn("connections") || !toolOn("drive")) { dispatch({ type: "app.notice", message: offLine() }); return; }
      dispatch({ type: "ui.watchAsked", watch: w.watch });
      void sendQuiet(watchFix(project, w.watch)).catch((e) => { dispatch({ type: "ui.watchAsked" }); explainRefusal(e); });
    },
  };
  // M52 (F30): the review of another AI tool's changes, on Now for the open folder only, with reviews and Flow on. Each
  // button is a press that names the card's own batch; nothing starts by itself. Fix it asks first (reviewCard.tsx), then
  // starts an ordinary task with its safety copy and Undo, counted as a fix: at the free limit it starts nothing.
  // M74: this project's own choice (review.modeHere), else the usual one.
  const reviewMode = reviewModeOf(useSetting("review.mode"), useSetting("review.modeHere"));
  const reviewOn = reviewShown(m.review, project, reviewMode, groups.on("review"));
  // M74 (review.whenNothing): with Close it quietly, a review that found nothing closes by itself after a few seconds,
  // and its History row says so (never "you said it looks fine").
  // M76: read on every render (a hook behind reviewOn && changed the hook order when the first review card came, and Home
  // stopped drawing: "Cannot read properties of null (reading 'getSnapshot')").
  const whenNothing = useSetting("review.whenNothing");
  const quietBatch = reviewOn && closesQuietly(m.review, whenNothing, m.reviewUndo) ? m.review!.batch : null;
  useEffect(() => {
    if (!quietBatch || !project) return;
    const t = setTimeout(() => {
      if (nowModel.current.review?.batch !== quietBatch || !closesQuietly(nowModel.current.review, setting("review.whenNothing"), nowModel.current.reviewUndo)) return;
      dispatch({ type: "ui.reviewDismissed", batch: quietBatch });
      void sendQuiet(reviewDismiss(project, quietBatch, "quiet")).catch(() => {});
    }, CLOSE_QUIETLY_MS);
    return () => clearTimeout(t);
  }, [quietBatch, project]);
  // M101: Put these files back, for the card's batch or a History row's (one flow at a time, reviewUndo.ts).
  const undoFlow = (batch: string, where: "card" | "history", idBase: string, flowOnly = false) => project ? (
    <ReviewUndoPart u={m.reviewUndo ?? null} project={project} batch={batch} idBase={idBase} flowOnly={flowOnly}
      onAsk={() => { dispatch({ type: "ui.reviewUndoAsked", project, batch, where }); void sendQuiet(lookCommand(project, batch)).catch(() => dispatch({ type: "ui.reviewUndoRefused" })); }}
      onOverwrite={(on) => dispatch({ type: "ui.reviewUndoOverwrite", on })}
      onYes={() => { const u = nowModel.current.reviewUndo; const c = u ? undoCommand(u) : null; if (!c) return; dispatch({ type: "ui.reviewUndoSent" }); void sendQuiet(c).catch(() => dispatch({ type: "ui.reviewUndoRefused" })); }}
      onCancel={() => dispatch({ type: "ui.reviewUndoClosed" })}
      // The card of a change put back no longer applies (the engine closed it too): Close takes it away with the flow.
      onClose={() => { const u = nowModel.current.reviewUndo; dispatch({ type: "ui.reviewUndoClosed" }); if (where === "card" && u?.stage === "done") dispatch({ type: "ui.reviewDismissed", batch }); }} />
  ) : null;
  const practiceHere = !!m.practice && !!project && m.practice.project === project;
  // M101: the card's files were put back from the card: its findings step aside, and the waiting item in the side goes.
  const undoneHere = !!m.review && m.reviewUndo?.where === "card" && m.reviewUndo.batch === m.review.batch && m.reviewUndo.stage === "done";
  const reviewHandlers = {
    undoPart: m.review && undoOffered(m.review, practiceHere) ? undoFlow(m.review.batch, "card", "home-review-undo") : undefined,
    undoTook: !!m.review && m.reviewUndo?.where === "card" && m.reviewUndo.batch === m.review.batch && m.reviewUndo.stage !== "refused",
    undoDone: undoneHere,
    // M76: Circle it on a Walk me through it step: Point at the problem's own ring on that line, on the person's press.
    onPoint: (st: TourStep) => { const r = nowModel.current.review; if (r && project && st.line && st.lineText) pointAt(pointChange(project, { file: st.file, line: st.line, lineText: st.lineText }, st.what)); },
    onReview: (proof: boolean, asked?: string) => {
      const r = nowModel.current.review;
      if (!r || !project) return;
      dispatch({ type: "ui.reviewAsked", batch: r.batch });
      void sendQuiet(reviewNow(project, r.batch, proof, asked)).catch((e) => dispatch({ type: "ui.reviewRefused", batch: r.batch, reason: refusalNotice(e) }));
    },
    // M69 step 3: Fix it on a key warning: the review runs with checks first, then Fix it asks its own question.
    onReviewFix: () => {
      const r = nowModel.current.review;
      if (!r || !project) return;
      dispatch({ type: "ui.reviewAsked", batch: r.batch, fixAfter: true });
      void sendQuiet(reviewNow(project, r.batch, true)).catch((e) => dispatch({ type: "ui.reviewRefused", batch: r.batch, reason: refusalNotice(e) }));
    },
    onDismiss: () => {
      const r = nowModel.current.review;
      if (!r || !project) return;
      dispatch({ type: "ui.reviewDismissed", batch: r.batch });
      // M57 feature 1: how it was closed, for its row in History (nothing for a batch skipped before any review).
      void sendQuiet(reviewDismiss(project, r.batch, dismissHow(r))).catch(explainRefusal);
    },
    // M57 feature 1: Copy for my AI reached the clipboard: counted (beta numbers, if on) and kept for History's row.
    onSentBack: () => {
      const r = nowModel.current.review;
      if (!r) return;
      dispatch({ type: "ui.reviewSentBack", batch: r.batch });
      count("review_send_back");
    },
    // M57 feature 7: Don't flag this kind here again saves the shared line in the project's memory, with its source. Only
    // for a kind it may silence (review.ts silenceCommand gives nothing for a key, a settings file or open data).
    onSilence: (kind: ReviewReasonKind) => {
      const r = nowModel.current.review;
      if (!r || !project) return;
      const c = silenceCommand(project, kind);
      if (!c) return;
      dispatch({ type: "ui.reviewSilenced", batch: r.batch, kind });
      void sendQuiet(c).catch(explainRefusal);
    },
    onAskFix: () => {
      const r = nowModel.current.review;
      if (!r) return;
      if (r.fix === "confirm") { dispatch({ type: "ui.reviewFixCancelled" }); return; }
      if (!toolOn("drive")) { dispatch({ type: "app.notice", message: offLine() }); return; }
      dispatch({ type: "ui.reviewFixAsked", batch: r.batch });
    },
    onFix: () => {
      const r = nowModel.current.review;
      if (!r || !project) return;
      // M58 (feature 9): in the key practice's copy, Fix it is the practice's fixed move (no model, no cost).
      // At any other step of that copy nothing is sent (the engine refuses a model fix there too).
      const route = reviewFixRoute(nowModel.current.practice, project);
      if (route === "practice") { practiceFix(nowModel.current.practice!); return; }
      if (route === "none") { dispatch({ type: "ui.reviewFixCancelled" }); dispatch({ type: "app.notice", message: S.practiceKey.fixHere }); return; }
      if (atFreeLimit(planNow(), nowModel.current.proUsage ?? null)) { dispatch({ type: "ui.reviewFixCancelled" }); dispatch({ type: "ui.proLimit", reason: "fixes", resetsOn: nowModel.current.proUsage?.resetsOn }); return; }
      dispatch({ type: "ui.reviewFixSent", batch: r.batch });
      dispatch({ type: "ui.undoClosed" });
      void sendQuiet(reviewFix(project, r.batch)).catch((e) => dispatch({ type: "ui.reviewRefused", batch: r.batch, reason: refusalNotice(e) }));
    },
    onCancelFix: () => dispatch({ type: "ui.reviewFixCancelled" }),
  };
  // The list on the left's review item: Now, with the card in view and the keyboard on it.
  const openReview = () => { pickTab("now"); setTimeout(() => { const el = document.getElementById(REVIEW_ID); el?.scrollIntoView({ block: "start" }); el?.focus({ preventScroll: true }); }, 0); };
  // Where was I's one next step: a button, so nothing starts until it is pressed.
  const whereNext = () => {
    const n = m.recap?.next;
    if (!n || !project) return;
    if (n.action === "fixWatch") { const w = m.watches[n.watch]; if (w) watchHandlers.onFix(w); return; }
    if (n.action === "findProblem") { if (!toolOn("findProblem")) { dispatch({ type: "app.notice", message: offLine() }); return; } homeDispatch({ type: "pick", tab: "now" }); pressed(); dispatch({ type: "ui.findProblem" }); void sendOrExplain(findProblem(project), () => dispatch({ type: "ui.pointClosed" })); return; }
    // M57 feature 6: Review the changes. The card is there: go to it. Not on the page (Home was reloaded): this press is the
    // ask, as Review them would be, with the project's checks.
    if (n.action === "review") {
      homeDispatch({ type: "pick", tab: "now" });
      if (nowModel.current.review) { openReview(); return; }
      pressed();
      void sendQuiet(reviewNow(project, undefined, true)).catch(explainRefusal);
      return;
    }
    homeDispatch({ type: "pick", tab: "now" });
  };
  useEffect(() => {
    const off = listen("opened", (e) => {
      const keyboard = !!(e.payload as { keyboard?: boolean } | null)?.keyboard;
      overReceipt.current = false;   // Home was away: the pointer is on it again only once it moves over it
      homeShown.current = true; setHomeOpen(true); openedAt.current = performance.now();
      // M55, adapts to you: the kind of app in front as Home opens (only the kind; Home ignores anything else).
      const k = frontKindOf({ kind: (e.payload as { front?: unknown } | null)?.front });
      if (k) setFrontKind(k);
      homeDispatch({ type: "opened", keyboard });
      // Feel round 1: Home opened by its keys shows focus rings at once; opened by a click it shows none until a key is used.
      document.documentElement.toggleAttribute("data-keys", keyboard);
      // Round 1: something that needs all of Home already waits (a question to allow, a plan): Home opens out at once, so the
      // chat never paints for a moment and the shape never grows twice.
      const small = (e.payload as { chat?: unknown } | null)?.chat === true;
      if (small && !chatHoldsNow.current()) { setChat(false); void invoke("home_expand").catch(() => {}); } else setChat(small);
      // M66: Home grows out of the notch (homeStage.tsx), in the same update that set the place it opens on, so it never
      // shows blank or the place it showed last. The motion is the stage's; with reduced or Less motion it fades.
      // M26: opened by a keyboard shortcut (the shell says instant, island.rs animates_open), it is simply there.
      // M70: opened while the notch showed its small panel, the shape grows on from that panel (homeShape.ts from).
      stageOpen.current(!!(e.payload as { instant?: boolean } | null)?.instant, fromOf(e.payload));
      // Opened from the Settings window's "Walk me through it" or "Open the practice list": do that now.
      const then = arrivalFrom(e.payload);
      if (then) onArrival.current(then);
      else if (keyboard) setTimeout(() => box.current?.focus(), 16);
      if (changesNow.current) rememberVersion(changesNow.current.remember);   // what changed has been on screen once
      warmSoon();
      // Coming back after a break: ask what happened while away. Only Companion's own history is used. The folder is read
      // as it is now: this listener is set up once, before the folder is known.
      const last = lastSeen();
      const here = projectRef.current;
      if (here) void sendQuiet(listTasks(here));   // must fix 11: whether the files changed since the last check, asked again
      // Where was I (F21) is Flow's; with Flow off the older three line version (core) is asked instead. Never in the background:
      // only when Home is opened, after the break chosen in Settings.
      // Recaps are Pro (the payments spec, section 2): on a plan that does not cover them, the older version is not asked,
      // so no Pro card ever comes up unasked. Where was I is free and is asked as before.
      if (last && here && recapDue(last, Date.now())) { if (toolOn("whereWasI")) void sendQuiet(whereWasI(here, new Date(last).toISOString())); else if (proCovers(planNow())) void sendQuiet(askRecap(here, new Date(last).toISOString())); }
      if (!last || Date.now() - last >= SESSION_GAP_MS) count("session");   // a new visit after a break, not every time the card opens
      touch();
    });
    // Every way Home goes away goes through the shell, which says so: a window that was just hidden sends no pointerleave.
    // Closing (Close, Esc, the island or the character again) folds Home back into the notch (homeStage.tsx listens).
    const offClosed = listen("closed", () => { overReceipt.current = false; homeShown.current = false; setHomeOpen(false); keysDown.current = null; setChat(false); });
    return () => { off.then((f) => f()); offClosed.then((f) => f()); };
  }, []);
  // Tell the app how tall the content is, so the panel fits it. M66 fix 14: Settings fills Home and scrolls inside it, so it
  // asks for its one height (settingsFit.ts), never the shape's own height back, or it stays at the last place's height.
  const tellHeight = (el: HTMLElement) => {
    homeStage.setContentH(shapeAsk(tabNow.current, el.offsetHeight));
    void invoke("resize_card", { height: shapeAsk(tabNow.current, el.offsetHeight), settings: tabNow.current === "settings" });
  };
  // Tell the app how tall the content is, so the panel fits it.
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    // M66: the page sizes Home's shape itself (homeShape.ts bodyHeight); the shell only keeps the height for the character.
    const ro = new ResizeObserver(() => tellHeight(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Settings uses the Large width and a fixed height while it is open (the spec, 3.1): told at once when the place changes.
  useEffect(() => { const el = inner.current; if (el) tellHeight(el); }, [home.tab]);

  // Show me how: the engine chose one or more points in the picture, in order. Each is played in turn (sequence.ts): the
  // Mac side snaps it to a real button and draws the pointer, its line follows, then a short pause and the next one. Only
  // the last one waits for the click. A guess below the confidence line is said in words, never drawn.
  const [walk, setWalk] = useState<{ goal: string; steps: string[] } | null>(null);
  const inLesson = useRef(false); inLesson.current = !!m.walk;
  // everydayWalk: the walkthrough on now is the everyday one (started by the key's look or a look again, showMe's mode),
  // so only its steps are a fix to look again at; an ordinary Show me question is never one (everyday.ts nextLookMode).
  const everydayWalk = useRef(false);
  // The everyday walkthrough, kept after it ends, so a look again still knows the steps already tried. Only in memory, and
  // forgotten when the everyday panel goes (closed, Stop everything, a look that failed), on a new look and when an
  // ordinary Show me question starts.
  const lastWalk = useRef<{ goal: string; steps: string[] } | null>(null);
  if (walk && everydayWalk.current) lastWalk.current = walk;
  useEffect(() => { if (!m.everyday) { lastWalk.current = null; everydayWalk.current = false; } }, [m.everyday]);
  const showmeNow = useRef(m.showme); showmeNow.current = m.showme;
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; req?: string; lastStepWorked?: unknown };
      if (ev.type !== "assist.point" || !ev.req?.startsWith("sm_")) return;
      // Its question was ended while it was being answered (the card closed, Stop): nothing of it is shown or said.
      if (!stillWanted(showmeNow.current)) return;
      const req = ev.req;
      player.current.hush();
      const steps = planSteps(targetsOf(ev), { lesson: inLesson.current });
      if (!steps.length) return;
      // Spoken when either switch says this answer is (Answer out loud: the Show me asked by voice), at the picked speed, so
      // each line is said whole before the next step's line cuts in (sequence.ts lineMs).
      const speaking = speakWhen({ speech: speechOn(), replies: repliesOn(), byVoice: voiceShowMe(voiceAsked.current, req, Date.now()) }).say;
      const speed = spokenSpeed();
      // Pace of step by step pointing (point.pace): the lead in, the pause and how long each line is read for.
      const pace = setting("point.pace");
      const aim = (s: Step) => invoke("showme_aim", {
        req, x: s.target.x, y: s.target.y, ocrId: s.target.ocrId ?? null, targetText: s.target.targetText, caption: s.target.caption,
        mark: s.target.mark ?? null, screen: s.target.screen ?? 1, step: s.index + 1, of: s.total, hold: s.hold,
        // M46: a flight time only with Fly to the place first on; otherwise the lead in is a plain pause between steps.
        flyMs: flightFor(s.total, setting("point.fly"), pace), fadeMs: lineMs(s.text, speaking, speed, pace),
      }).then((r) => {
        const out = r as { ok?: boolean; why?: string } | undefined;
        // The window the picture was taken of changed: nothing more is drawn over it (rule 22). Say so in words.
        if (out?.ok === false && out.why === "window_changed") dispatch({ type: "app.showme", stage: "window_changed", message: S.sequenceWindowChanged });
        // Only a guess, and the person asked for words then (point.guesses): the shell drew nothing; say where to look.
        if (out?.ok === false && out.why === "guess") { words({ ...s, text: guessWords(s.target.targetText, s.target.caption) }); return true; }
        return out?.ok !== false;
      }, () => false);
      const words = (s: Step) => {
        const say = () => dispatch({ type: "app.showme", stage: "not_sure", message: s.text, req, step: s.index + 1, of: s.total });
        // The last step said in words ends it: what was seen is forgotten. Before that, only the pointer is taken away.
        if (s.index === s.total - 1) void invoke("showme_clear").then(say); else void invoke("showme_hide").then(say);
      };
      player.current.start(steps, { aim, words }, speaking, speed, pace);
      // The look's verdict on a step moved on from without asking (Did that work? only when unsure) is written down first.
      const verdict = ev.lastStepWorked;
      if (steps.some((s) => s.draw)) setWalk((w) => (w ? { ...w, steps: [...judged(w, verdict).steps, stepsLine(steps)] } : w));
      else setWalk((w) => (w ? judged(w, verdict) : w));
    });
    return () => { off.then((f) => f()); player.current.hush(); };
  }, []);
  // M86, Label it: the engine's labels go to the shell, which checks them (labels.rs) and draws them over the screen the
  // picture was of. Only for the Show me still waiting for them; nothing is drawn after it was ended.
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; req?: string; labels?: unknown };
      if (ev.type !== "assist.labels" || !ev.req?.startsWith("sm_") || !Array.isArray(ev.labels)) return;
      if (!stillWanted(showmeNow.current)) return;
      player.current.hush();
      const n = ev.labels.length;
      void invoke("showme_labels", { req: ev.req, labels: ev.labels }).then((r) => {
        const out = r as { ok?: boolean; why?: string } | undefined;
        if (out?.ok) dispatch({ type: "app.showme", stage: "labelled", message: labelledLine(n, setting("home.escStops") !== false), req: ev.req });
        else if (out?.why === "window_changed") dispatch({ type: "app.showme", stage: "window_changed", message: S.sequenceWindowChanged });
        else if (out?.why !== "gone") dispatch({ type: "app.showme", stage: "error", message: S.m86.labelsFailed });
      }, () => dispatch({ type: "app.showme", stage: "error", message: S.m86.labelsFailed }));
    });
    return () => { off.then((f) => f()); };
  }, []);
  // Point at the problem: the key checks the project; when a place comes back, the pointer flies there. Any Show me answer
  // still playing ends first, here and in the shell, so none of its later steps or lines lands on top of this one.
  const pointProblem = (project: string, problem: unknown) => { player.current.hush(); void invoke("point_problem", { project, problem }); };
  // A place made by the card itself (what changed, your turn): pointed at the same way, through pointProblem.
  const pointAt = (x: { project: string; problem: Problem }) => { if (pointsOnScreen(x.problem)) pointProblem(x.project, x.problem); };
  const projectRef = useRef(project); projectRef.current = project;
  const firstRunRef = useRef(!onboarded); firstRunRef.current = !onboarded;
  useEffect(() => {
    // The key and the Find the problem chip on Home take one path (latest.current.find).
    const offKey = listen("find-problem", (e) => latest.current.find(e.payload));
    // A folder dropped on the character with Fix this project (main.rs drop_open_project): it is the project now, so Find
    // runs in it at once, even before the page has drawn the new folder.
    const offDropFind = listen("home-find", (e) => { const p = (e.payload as { project?: unknown })?.project; if (typeof p === "string" && p) { projectRef.current = p; latest.current.find(null); } });
    const offFound = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; verdict?: string; problem?: Problem; project?: string };
      // A practice copy opened again runs Find by itself (resume): that answer is shown on the card, never pointed at on the
      // screen, since nobody pressed anything (rule 5). Show me where points at it on a press.
      if (ev.type === "problem.found" && quietFind.current === ev.project) { quietFind.current = ""; return; }
      // The first run's own check shows its verdict on the first run only (m67 bug 27).
      if (pointsOnFound(ev, { project: projectRef.current, firstRun: firstRunRef.current }) && pointsOnScreen(ev.problem) && ev.project) pointProblem(ev.project, ev.problem);
    });
    return () => { offKey.then((f) => f()); offDropFind.then((f) => f()); offFound.then((f) => f()); };
  }, []);
  // Your turn (off unless turned on in Settings): the person asked to make the second of two identical changes themselves.
  // Once the engine has put that place back, it is rung the same way Point at the problem rings a line (light first).
  const yourTurn = useSetting("teach.yourTurn") === true;
  const teachWant = useRef("");
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; made?: boolean; project?: string; checkpoint?: string; target?: { file: string; line: number; lineText: string } };
      if (ev.type !== "teach.ready" || ev.checkpoint !== teachWant.current) return;
      teachWant.current = "";
      if (ev.made && ev.target && ev.project === projectRef.current) pointAt(pointChange(ev.project, ev.target, S.teachHere));
    });
    return () => { off.then((f) => f()); };
  }, []);
  const tryTheNextOne = (checkpoint: string) => { if (!project) return; pressed(); teachWant.current = checkpoint; dispatch({ type: "ui.teachAsked", checkpoint }); void send(tryNextOne(project, checkpoint)); };
  // Hold to talk: the words come back as text, are put in the box, and are sent only if the person turned auto send on.
  // Reactions and celebrations: one setting for the whole app, on unless turned off.
  const fun = useSetting("fun.reactions") === true;
  // Why spoken words waited in the box although auto send is on (they mean wait or stop, or ask about the screen). Gone
  // once the box is changed.
  const [voiceHint, setVoiceHint] = useState<HeardKind | null>(null);
  // Hold to talk sends by itself only when turned on (talk.autoSend); changed in Settings, Keys and voice, and in the first run, always
  // through the shell (settingsStore.ts).
  const autoSend = useSetting("talk.autoSend") === true;
  // Text size follows the setting in force, from the shell's first answer on.
  const size = useSetting("display.textSize");
  useEffect(() => { applyTextSize(textSizeFrom(size)); }, [size]);
  // The one migration of the choices kept in this page's storage before the registry: Home only, once (settingsStore.ts).
  useEffect(() => { void migrateFromPageStorage(); }, []);
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; stage?: string; text?: string; language?: string; micMissing?: unknown };
      // Where the words may go is taken as the keys go down (listening begins; the line that follows for a microphone that
      // is away keeps it), never from where the pointer is when they come back. A hold that ends any other way forgets it.
      if (ev.type === "app.voice" && ev.stage === "listening" && !ev.micMissing) keysDown.current = { followUpShown: followShown.current, overReceipt: overReceipt.current, byPointing: setting("talk.followUpByPointing") === true, homeShown: homeShown.current };
      else if (ev.type === "app.voice" && ev.stage !== "listening" && ev.stage !== "transcribing" && ev.stage !== "heard") keysDown.current = null;
      if (ev.type === "app.voice" && ev.stage === "heard" && ev.text) {
        // The language picked in Settings comes with the words (English only at first: another one waits for Start).
        const lang = typeof ev.language === "string" ? ev.language : "auto";
        // Into the follow up box of the finished task the pointer was on as the keys went down (Follow up by pointing),
        // while that box still shows; else the ask box.
        const to = heardGoesTo({ showme: askModeRef.current === "showme", atKeysDown: keysDown.current, followUpShownNow: followShown.current });
        keysDown.current = null;
        if (to === "followUp") {
          // Never sent by itself unless auto send is on, and then only a clear request for work.
          // m67 bug 17: added after anything typed there, never over it; joined words wait for the person's press.
          const into = heardInto(followTextNow.current, ev.text);
          setFollowText(into.text); followFromVoice.current = true;
          if (autoSend && !into.joined && sendsItself(ev.text, lang)) setTimeout(() => sendFollowNow.current(), 0);
        } else {
          homeDispatch({ type: "pick", tab: "now" });   // the box is on Now
          const typed = box.current?.value ?? "";
          const kind = heardKind(ev.text, lang);
          // After the Show me key the words are a question about the screen; "wait" or "never mind" waits in the box instead.
          // Words typed in the box stay there (m67 bug 17).
          if (to === "showme" && kind !== "holdOff") { fromVoice.current = true; sentFromBox("showme"); showMeRef.current(ev.text, ev.text, []); setAskMode("task"); if (!typed.trim()) clearBox(); setVoiceHint(null); }
          else {
            // m67 bug 17: spoken words are added after the typed words, never over them (or the saved draft). With typed
            // words there the box waits for Start: auto send never sends only the spoken part, nor the whole unasked.
            const into = heardInto(typed, ev.text);
            setBox(into.text);
            fromVoice.current = true;
            setVoiceHint(autoSend && !into.joined && kind !== "work" && kind !== "short" ? kind : null);
            if (to === "showme") setVoiceHint("holdOff");
            // With files added, the words wait in the box for Start: they never go with files by themselves. Words that mean
            // wait or stop, or ask about the screen, wait too (askbox.ts sendsItself).
            else if (autoSend && attachedNow.current.length === 0 && !into.joined && sendsItself(ev.text, lang)) setTimeout(() => submitNow.current(), 0);
            else setTimeout(() => box.current?.focus(), 0);
          }
        }
        dispatch({ type: "ui.voiceClosed" });
      }
    });
    return () => { off.then((f) => f()); };
  }, [autoSend]);

  // Pressed from the keyboard: the next question typed or spoken is about the screen.
  const [askMode, setAskMode] = useState<"task" | "showme">("task");
  const askModeRef = useRef(askMode); askModeRef.current = askMode;
  const showMeRef = useRef<(q: string, g: string, s: string[]) => void>(() => {});
  useEffect(() => {
    const off = listen("showme-mode", (e) => { setAskMode("showme"); if (boxTakesKeyboard(e.payload)) setTimeout(() => box.current?.focus(), 0); });
    // Stop everything ends the Show me key's question too: words heard after it are never a question about the screen.
    const offStop = listen("runner-event", (e) => { if ((e.payload as { type?: string } | null)?.type === "app.stop_everything") setAskMode("task"); });
    return () => { off.then((f) => f()); offStop.then((f) => f()); };
  }, []);
  // settle: this look follows an action (a click, an answer), so the shell may wait for the page to stop changing first
  // (waitsForPage: bounded, the light on throughout, Stop ends it).
  // mode: an everyday look (everyday.ts), "everyday" for the first look and "recheck" to look again; otherwise a question.
  // before: with "recheck", the spreadsheet error code the first look read, so the engine can prove it gone.
  // An ordinary question (no mode) is not the everyday walkthrough: the everyday panel closes and what it saw is forgotten,
  // so no look again can land on it. The everyday look counts its press on the key, so only a question counts a use here.
  const showMe = (question: string, goal: string, steps: string[], settle = false, mode?: "everyday" | "recheck" | "label", before?: string) => {
    if (!mode && steps.length === 0) count("anywhere_use");
    if (m.showme?.stage === "pointing_roughly") count("soft_ring_corrected");
    everydayWalk.current = !!mode;
    if (!mode) { lastWalk.current = null; if (nowModel.current.everyday) dispatch({ type: "ui.everydayClosed" }); }
    player.current.hush(); setWalk({ goal, steps });
    // M86, Label it: a question that asks for labels ("label this", "which of these do I need?") is the same one capture,
    // answered with labels as data (labelReveal.ts labelAsk).
    // Never for a walkthrough's next step or a look after a click: those always point.
    mode = mode ?? (steps.length === 0 && !settle && labelAsk(question) ? "label" : undefined);
    void invoke("showme_start", { question, allScreens: allScreensOn(), settle, mode, before });
  };
  // An everyday stuck moment: Show me's own look (light first, secrets covered, nothing kept), asking what is wrong and the
  // first steps of the fix. Its answer names the problem (assist.problem), then its steps play like any Show me answer.
  // question: the first look's own, or Show me the steps' (the problem already named). The press was counted on the key.
  const lookEveryday = (question = EVERYDAY_ASK) => {
    lastWalk.current = null;
    homeDispatch({ type: "pick", tab: "now" });
    dispatch({ type: "ui.everydayLook", mode: "everyday" });
    showMe(question, everydayGoal(""), [], false, "everyday");
  };
  // Look again (Check it is fixed): whether the error is gone, and the next step if it is not. Only the everyday
  // walkthrough's steps count as tried. worked false: the person said the last step did not work, so it is named and never
  // suggested again (anywhere.ts). It carries the code the first look read (ed.code), the engine's only proof of gone.
  const checkEveryday = (worked?: boolean) => {
    const ed = nowModel.current.everyday;
    if (!ed) return;
    pressed();
    // lastWalk is only ever this problem's own walkthrough (forgotten on a new look, on Close and on Stop), so its steps
    // still count after a look again renamed what is left to fix.
    const base = (everydayWalk.current && walk ? walk : null) ?? lastWalk.current ?? { goal: everydayGoal(ed.problem), steps: [] };
    const w = worked === false ? answered(base, false) : base;
    dispatch({ type: "ui.everydayLook", mode: "recheck" });
    showMe(checkQuestion(w), w.goal, w.steps, true, "recheck", ed.code);
  };
  latest.current.lookEveryday = lookEveryday;
  // Point at the problem (the key in any app, or Find the problem on Home): the project's checks, or with no project, or an
  // app in front that is not a code tool, a look at the screen instead (everyday.ts). On Home nothing else is in front, so
  // with a project open its checks run. Set again at each draw, so the key's listener (set up once) uses the newest one.
  latest.current.find = (payload: unknown) => {
    pressed();
    // The key works in any app (everyday.ts): with no project, or with an app in front that is not a code tool, it looks
    // at the screen instead (point.everyday, on unless turned off; off, exactly as before). Only the kind of app in
    // front is known, never its id.
    const route = heroRoute({ everyday: setting("point.everyday") !== false && toolOn("showMe"), project: projectRef.current, front: frontOf(payload), practice: nowModel.current.practice?.project === projectRef.current });
    // One press, counted once: the key, and an anywhere use (the project route counts a builder use).
    if (route === "screen") { count("hero_press"); count("anywhere_use"); latest.current.lookEveryday(); return; }
    if (route === "noProject") { dispatch({ type: "app.showme", stage: "error", message: S.pointNoProject }); return; }
    // A check already running answers this press too. A second Find would only be refused, and its "cancelled" answer
    // would end the running check's panel (and a practice's own checks) before the real answer came.
    if (nowModel.current.point?.stage === "checking") { homeDispatch({ type: "pick", tab: "now" }); return; }
    dispatch({ type: "ui.findProblem" }); homeDispatch({ type: "pick", tab: "now" }); count("hero_press"); count("builder_use");
    void sendOrExplain(findProblem(projectRef.current), () => dispatch({ type: "ui.pointClosed" }));
  };
  const findFromHome = () => latest.current.find(null);
  // Fix it on a problem that is known (the point card's, Home's main button, the first run's last screen): one route, so
  // the three never start different fixes for one problem. In a practice copy whose problem was found, the practice's own
  // fix; else look deeper first (Rescue), as usual; one small checked fix when Settings says so and the problem is one line
  // (point.fixWith). The fix asked next sets its own state; if it is refused, the agent is not left on Needs you anywhere.
  // M58 (feature 8, UI 4): Fix it answers at once. The found problem stays on screen, marked "Starting the fix", until
  // the engine's first event for the fix (model.ts); a refusal leaves it as it was, with the reason.
  const fixKnown = () => {
    const pt = nowModel.current.point?.stage === "found" ? nowModel.current.point : null;
    if (pt?.fixing) return;
    if (pt) { putAside(pt.agent); void invoke("showme_clear"); }
    if (!projectRef.current) return;
    const here = projectRef.current;
    const route = pointFixRoute(setting("point.fixWith"), pt?.problem, nowModel.current.practice, here);
    const refusedFix = () => dispatch({ type: "ui.pointFixRefused" });
    if (route === "practice") practiceFix(nowModel.current.practice!);   // it closes the point card itself
    else if (route === "smallFix" && pt) { pressed(); dispatch({ type: "ui.pointFixing" }); dispatch({ type: "ui.undoClosed" }); void sendOrExplain(fixFound(here, { label: pt.label, detail: pt.message, problem: pt.problem }), refusedFix); }
    // M72 (the walkthrough, item 12): Fix it on a failed check with no found problem on screen answers at once too
    // (Starting the fix, with Stop), until the engine's first event; a refusal puts the page back as it was.
    else if (pt) { dispatch({ type: "ui.pointFixing" }); void send(diagnose(here)).catch(refusedFix); }
    else { pressed(); dispatch({ type: "ui.taskSent", words: S.review.fixStarting }); void send(diagnose(here)).catch((e) => { dispatch({ type: "ui.taskSendFailed" }); explainRefusal(e); }); }
  };
  // Anywhere mode: after each click, "did that work?" before the next step. A step that did not work is not suggested again.
  // With "Ask Did that work? after each step" set to only when unsure (showme.askWorked), a clean click on a solid ring
  // moves on by itself: the step is written down as clicked, not checked, and the next look checks it first.
  const [asking, setAsking] = useState(false);
  const nextStep = (worked = true, notChecked = false) => {
    if (!walk) return;
    setAsking(false);
    const w = notChecked ? clicked(walk) : answered(walk, worked);
    if (atLimit(w)) { void invoke("showme_clear"); setWalk(null); dispatch({ type: "app.showme", stage: "error", message: S.anywhereLimit }); return; }
    // A step of the everyday fix (that walkthrough only, never an ordinary Show me question): the next look first checks
    // whether the error is gone ("recheck"), so fixed only ever comes from a look.
    const mode = nextLookMode(everydayWalk.current, nowModel.current.everyday);
    if (mode) dispatch({ type: "ui.everydayLook", mode });
    showMe(nextQuestion(w), w.goal, w.steps, settlesBeforeLook(mode, setting("showme.waitForPage"), setting("showme.askWorked")), mode, mode ? nowModel.current.everyday?.code : undefined);
  };
  // How this answer's ring went, for asksWorked: a soft ring (a guess), or a click off the target before the hit.
  const ringLook = useRef({ req: "", soft: false, missed: false });
  useEffect(() => {
    const r = m.showme?.req ?? "", st = m.showme?.stage;
    if (!r) return;
    if (ringLook.current.req !== r) ringLook.current = { req: r, soft: false, missed: false };
    if (st === "pointing_roughly") ringLook.current.soft = true;
    if (st === "your_turn_miss") ringLook.current.missed = true;
  }, [m.showme?.stage, m.showme?.req]);
  // In a walkthrough, once the person clicked the step (or it was clicked for them), the next step follows on its own.
  const stage = m.showme?.stage;
  // The walkthrough ends whenever the pointer goes away (Esc, Stop everything, closing, waiting too long).
  // A multi step answer still playing also stops when the Mac side took a step's ring away because its window changed.
  useEffect(() => { if (sequenceOver(m.showme)) player.current.hush(); if (!m.showme) { setWalk(null); setAsking(false); } }, [m.showme]);
  useEffect(() => {
    // Only a walkthrough's own ring moves it on (a Show me ring carries an "sm_" request; Point at the problem's does not).
    if (!walk || !m.showme?.req?.startsWith("sm_") || (stage !== "your_turn_done" && stage !== "done_for_you")) return;
    if (!asksWorked({ setting: setting("showme.askWorked"), how: stage, soft: ringLook.current.soft, missed: ringLook.current.missed })) {
      const t = setTimeout(() => nextStep(true, true), 400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setAsking(true), 900);
    return () => clearTimeout(t);
  }, [stage]);
  showMeRef.current = showMe;
  // An everyday look's answer (everyday.ts; the model keeps what it says). The walkthrough's goal names the problem, so the
  // next look knows what it is fixing. With no step to point at (nothing wrong, gone, or only words) the look is over and
  // what it saw is forgotten; with steps, they come next as an ordinary Show me answer.
  useEffect(() => {
    const off = listen("runner-event", (e) => {
      const ev = e.payload as { type?: string; req?: string; mode?: string; found?: boolean; steps?: number; problem?: string };
      if (ev.type !== "assist.problem" || !ev.req?.startsWith("sm_")) return;
      if (!stillWanted(showmeNow.current) || showmeNow.current?.req !== ev.req) return;
      if (ev.mode === "everyday" && ev.found && ev.problem) { const goal = everydayGoal(ev.problem); setWalk((w) => (w ? { ...w, goal } : w)); }
      if (!ev.steps) { void invoke("showme_clear"); setWalk(null); }
    });
    return () => { off.then((f) => f()); };
  }, []);
  // Guided lessons: each step is pointed at once (the light comes on first), and the person's own click moves it on.
  const pickTab = (t: Tab) => { rememberTab(t); homeDispatch({ type: "pick", tab: t }); };
  // Feel round 2: a place in the row pressed while it is open goes back to its top (smoothly, unless motion is reduced),
  // never away to another place.
  const pressPlace = (t: Tab) => { if (t === home.tab) { root.current?.scrollTo?.({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); return; } pickTab(t); };
  // M73 (fluid, item 9): Up and Down move the keyboard between the rows of the one list on this place (never the example row).
  const moveRow = (dir: 1 | -1): boolean => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".work .ui-mlist > li:not([data-ghost]) :is(button.ui-mrow-main, .ui-mrow-act)")).filter((b) => b.offsetParent !== null);
    if (!rows.length) return false;
    const at = rows.indexOf(document.activeElement as HTMLElement);
    rows[at < 0 ? (dir > 0 ? 0 : rows.length - 1) : paletteMove(at, rows.length, dir)].focus();
    return true;
  };
  // M73 (fluid, item 12): the fix just kept, while its "Kept. Undo" toast shows.
  const [kept, setKept] = useState<{ checkpoint: string; n: number } | null>(null);
  // The gear: Settings in its own window; if the app cannot open it, Settings inside Home as before.
  // Settings lives inside Home (M20, the founder: not in a separate window): the gear, Command comma and the notch's
  // Settings button all open it here.
  const gear = () => pickTab("settings");
  // M33: a fix just proven is said beside the pointer too (the drop that follows it), as HeyClicky announces at the cursor.
  // Only what the verdict calls proven (M45): a pass on a task that then stopped or hit a limit is not said as done.
  // "Fixed. Checks pass." only over a real fix: a pass that changed nothing fixed nothing (must fix 7).
  const provenAt = receiptVerdict(m)?.kind === "proven" && !m.receipt!.gone ? m.receipt!.checkpoint : null;
  useEffect(() => { if (provenAt) void invoke("follow_say", { text: S.followDone }).catch(() => {}); }, [provenAt]);
  // Round 1 (the founder: "when I open the chat, I cannot close it fully"): Esc closes Home (and so the small chat) wherever
  // the keys are in it, also after a click on its plain part, which leaves them on the page itself, not in Home. Only while
  // Home shows; a field, a menu or a choice that uses Esc itself stops it first (its own stopPropagation or preventDefault).
  // Feel round 1 (the founder's shots, 18 Nov 2026: a thick ring on a place after a click, and on opening): a focus ring
  // shows only once the keyboard is used in Home (data-keys on the page's root), never after a click or a focus Home set
  // itself. A key that is only a modifier does not count; a press of the pointer takes the rings away again.
  useEffect(() => {
    const el = document.documentElement;
    const onKey = (e: KeyboardEvent) => { if (!["Shift", "Control", "Alt", "Meta", "CapsLock", "Fn"].includes(e.key)) el.setAttribute("data-keys", ""); };
    const onPointer = () => el.removeAttribute("data-keys");
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => { window.removeEventListener("keydown", onKey, true); window.removeEventListener("pointerdown", onPointer, true); };
  }, []);
  const escClose = useRef(() => {}); escClose.current = () => { box.current?.blur(); player.current.hush(); closeHome(); };
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !homeShown.current) return;
      // QA1: More ways to ask open closes first, as a popover does; Esc again closes Home (it closed Home at once).
      const pop = e.key === "Escape" && !e.isComposing && e.keyCode !== 229 ? root.current?.querySelector<HTMLDetailsElement>("details.more[open]") : null;
      if (pop) { e.preventDefault(); pop.open = false; pop.querySelector("summary")?.focus(); return; }
      if (e.key === "Escape" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); box.current?.blur(); player.current.hush(); closeHome(); }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, []);
  // Command comma opens Settings, as in every Mac app (Apple's menu bar guidance).
  const gearRef = useRef(gear); gearRef.current = gear;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && e.key === "," && !e.isComposing) { e.preventDefault(); gearRef.current(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // Round 1: how many times the engine has said hello, so a list it could not answer yet is asked again (below).
  const [hellos, setHellos] = useState(0);
  useEffect(() => {
    const off = listen("runner-event", (e) => { if ((e.payload as { type?: unknown } | null)?.type === "runner.hello") setHellos((n) => n + 1); });
    return () => { off.then((f) => f()); };
  }, []);
  // What each tab shows is asked for whenever it is the one showing (picked, or shown by itself), and again for a new folder:
  // the lessons (those that read the project need a chosen folder; the others, installing a tool or leaving a builder, do
  // not), what Companion knows, and the task history.
  useEffect(() => {
    // Round 1: a list the shell refused (the engine not connected yet, or restarting) is asked again when the engine says
    // hello (`hellos`); Memory says so with its Try again instead of looking up what it knows for ever.
    if (home.tab === "learn") { void sendQuiet(walkList(project || NO_PROJECT)).catch(() => {}); loadPractice(); if (needsMacCheck(m.doctor)) void sendQuiet(checkMac()).catch(() => {}); if (toolOn("tutor")) void sendQuiet(tutorList()).catch(() => {}); }
    if (home.tab === "memory" && project) void sendQuiet(listMemory(project)).catch((err) => dispatch({ type: "protocol.error", failed: "memory.list", reason: err instanceof Error ? err.message : String(err) }));
    if (home.tab === "did" && project) void sendQuiet(listTasks(project)).catch(() => {});
  }, [home.tab, project, hellos]);
  // Node was installed while Home stayed open: coming back to Companion checks again, only on Learn and only while Node is
  // flagged missing.
  useEffect(() => {
    if (home.tab !== "learn" || !nodeMissing(m.doctor)) return;
    const again = () => void sendQuiet(checkMac());
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, [home.tab, m.doctor]);
  const beginLesson = (lesson: string, fresh: boolean) => {
    // With no folder chosen the lesson is asked to start without one; if it needs a project it says so itself.
    pressed();
    const c = walkStart(projectRef.current || NO_PROJECT, lesson, fresh);
    noAim.current = false; aimed.current = ""; acted.current = ""; afterAct.current = false; clearTimeout(actTimer.current);
    const walk = (c as { id: string }).id;
    dispatch({ type: "ui.walkRequested", walk }); homeDispatch({ type: "pick", tab: "learn" }); void send(c);
    return walk;
  };
  // M70: the small panel's Ask and Review changes. Shown and scrolled to, never focused: Home opened without the keyboard
  // (main.rs island_go), and it takes the keys only when the person clicks into it (rule 9).
  const showAsk = () => { setTimeout(() => box.current?.scrollIntoView({ block: "nearest" }), 0); };
  const showReview = () => { setTimeout(() => document.getElementById(REVIEW_ID)?.scrollIntoView({ block: "start" }), 0); };
  // M113 review: the project the feed line was in is open now (after Open <project>): the same press is read again there.
  useEffect(() => {
    const want = feedAfterOpen.current;
    if (!want || want.project !== project) return;
    feedAfterOpen.current = null;
    onArrival.current({ do: "feed", key: want.key });
  }, [project]);
  onArrival.current = (t: HomeArrival) => {
    if ("place" in t) { if (t.place === "ask") { pickTab("now"); showAsk(); return; } }
    // From the panel under the notch: the two things Squibby is for.
    if ("do" in t) {
      if (t.do === "review") { pickTab("now"); if (nowModel.current.review) showReview(); return; }
      // M113 review: a line of the live feed. This work's review when it is in; else a plain line saying when it comes, or
      // which project the changes are in (notchFeed.ts feedPress), never an older review as if it were this one.
      if (t.do === "feed") {
        pickTab("now");
        setFeedAway(null);
        const cur = nowModel.current, s = cur.feed?.find((x) => x.key === t.key), on = reviewMode !== "off";
        // M113 review: the work's session went before Home opened: a plain line, never whatever review is there.
        if (!s) { dispatch({ type: "app.notice", message: S.m113.gone(on) }); return; }
        const go = feedPress(s, project, cur.review, on), tool = s.tool ? S.doneSignal.tool[s.tool] : "";
        if (go === "review") showReview();
        else if (go === "later") dispatch({ type: "app.notice", message: S.m113.later(tool) });
        else if (go === "settling") dispatch({ type: "app.notice", message: S.m113.settling(tool) });
        // M113 review: one button opens that project (the person's own tap), then the same press is read again there.
        else if (go === "elsewhere") setFeedAway({ project: s.project, key: s.key });
        return;
      }
      // The notch's Undo this fix: the receipt's own question, on Now (it is never undone without the person's yes there).
      if (t.do === "undo") { pickTab("now"); if (m.receipt && undoCan(m, project)) dispatch({ type: "ui.undoAsked", checkpoint: m.receipt.checkpoint }); return; }
      // M72 (item 15): over a failed check the panel's button says Fix it, and does what Home's Fix it does.
      if (t.do === "find") { if (homeStatus(nowModel.current, project, Date.now()).kind === "failing") fixKnown(); else findFromHome(); } else shipIt(); return;
    }
    // The notch's Add your key: Settings, at that place (Account, Your Claude).
    if ("set" in t) { setSetPlace(t.set); pickTab("settings"); return; }
    if ("lesson" in t) beginLesson(t.lesson, false); else pickTab(t.place === "settings" ? "settings" : "learn");
  };
  // The setting practice opens the lesson made from its project, and knows that lesson by its walk id.
  const practiceLesson = () => { const walk = beginLesson(SETTINGS_LESSON_ID, true); dispatch({ type: "ui.practiceLesson", walk }); };
  const aimed = useRef(""), staleReq = useRef<string | undefined>(undefined), acted = useRef(""), actTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), noAim = useRef(false), afterAct = useRef(false);
  const wk = m.walk;
  const wkKey = wk ? `${wk.id}:${wk.index}:${wk.variant}` : "";
  useEffect(() => {
    if (!wk || wk.stage !== "step") { if (aimed.current) { aimed.current = ""; void invoke("showme_clear"); } return; }
    if (aimed.current === wkKey) return;
    aimed.current = wkKey; staleReq.current = m.showme?.req;
    // The screen permission was not given: words only, and it is not asked for again at every step. The setting practice's
    // lesson is words only by design (free, no Claude).
    if (noAim.current || lessonWordsOnly(m)) return;
    // A step that follows the person's action (a click, I did it, an answer) may wait for the page to settle first.
    const settle = afterAct.current && waitsForPage(setting("showme.waitForPage"), setting("showme.askWorked"));
    afterAct.current = false;
    void invoke("showme_start", { question: `Where do I click for this: ${wk.find}`, allScreens: allScreensOn(), settle });
  }, [wkKey, wk?.stage]);
  useEffect(() => { if (wk && m.showme?.stage === "needs_permission") noAim.current = true; }, [m.showme?.stage, wkKey]);
  useEffect(() => { if (!wk) { clearTimeout(actTimer.current); } }, [wk]);
  useEffect(() => {
    // Only this step's own ring counts: a ring left over from the step before has the old request id. A ring click is only a
    // click: on a step the project proves, the runner says what is not there yet (walk.wait) and waits for "I did it".
    const r = m.showme?.req;
    if (!wk || wk.stage !== "step" || !r?.startsWith("sm_") || r === staleReq.current) return;
    if ((m.showme?.stage !== "your_turn_done" && m.showme?.stage !== "done_for_you") || acted.current === wkKey) return;
    acted.current = wkKey;
    clearTimeout(actTimer.current);
    actTimer.current = setTimeout(() => { afterAct.current = true; void send(walkActed(wk.id, m.showme?.stage === "done_for_you" ? "done_for_you" : "clicked", wk.index)); }, 700);
  }, [m.showme?.stage, m.showme?.req, wkKey]);
  // A click in another app while Home is open (the shell sees only that a press started outside Companion's windows).
  const onboardingNow = useRef(!onboarded); onboardingNow.current = !onboarded;
  // Step aside for what Home opens (home.stepAside, off unless turned on): after a link, the email for Report a problem or
  // Finder showing the support log, Home closes the way Esc does, unless something on it waits for the person (home.ts).
  const stepAside = () => { if (stepsAside(nowModel.current, onboardingNow.current, setting("home.stepAside") === true)) { box.current?.blur(); player.current.hush(); closeHome(); } };
  opened.stepAside = stepAside;
  // A new version is ready (the shell's "update-ready", from the daily check or Settings): a notice on every tab with
  // Install, pressed by the person, never while something runs (updates.ts installAllowed; the shell checks again).
  const [updateReady, setUpdateReady] = useState<string | null>(null);
  const [updateNote, setUpdateNote] = useState("");
  useEffect(() => {
    const off = listen("update-ready", (e) => { setUpdateReady(readyVersion(e.payload)); setUpdateNote(""); });
    return () => { off.then((f) => f()); };
  }, []);
  // M89: an update installs while the person is away. The shell sends "update-quiet-ready" only after 5 minutes with no
  // input, nothing running, no call, no screen look and no listening; this page adds its own check (quietInstallOk) and the
  // switch (updates.quiet), and the shell checks everything again before it installs. After the restart, the note says so.
  useEffect(() => {
    const off = listen("update-quiet-ready", () => {
      if (typingNow() || !quietInstallOk(nowModel.current, setting("updates.quiet"))) return;
      void invoke("install_update", { quiet: true }).catch(() => { /* not now: the shell asks again after the next quiet stretch */ });
    });
    void invoke("update_note_take").then((v) => { const w = updatedWords(v); if (w) dispatch({ type: "app.notice", message: w }); }).catch(() => {});
    return () => { off.then((f) => f()); };
  }, []);
  const installUpdate = () => { if (!installAllowed(nowModel.current)) return; setUpdateNote(updateLine({ stage: "installing" }, "", true)); const prev = found.update; void invoke("install_update").catch((e) => { const r = afterInstallFailed(prev, String(e)); found.update = r.update; setUpdateNote(r.note || String(e)); }); };
  useEffect(() => {
    // Founder round 1 (17 Nov 2026, "when I open the chat, I cannot close it fully"): the small chat holds nothing that waits
    // for a tap (chatHolds opens it out for that), so a click elsewhere always folds it, unless words are being typed in it.
    const off = listen("home-click-away", () => { if (chatOn.current ? chatClosesAway(setting("home.closeOnClickAway") === true, typingNow()) : closesOnClickAway(nowModel.current, onboardingNow.current, setting("home.closeOnClickAway") === true, typingNow())) { box.current?.blur(); player.current.hush(); closeHome(); } });
    // M66 step 5: the pointer left a Home that pointing opened. It folds back the same way, only when nothing on it waits for
    // the person (a question, an approval, words being typed); else it stays, and is the person's now (the shell asks once).
    // Step 6: and only with Close Home when I click another app on, as the shell also checks.
    const offLeft = listen("home-pointer-left", () => { if (chatOn.current ? chatClosesAway(setting("home.closeOnClickAway") === true, typingNow()) : closesOnClickAway(nowModel.current, onboardingNow.current, setting("home.closeOnClickAway") === true, typingNow())) { box.current?.blur(); player.current.hush(); closeHome(); } });
    return () => { off.then((f) => f()); offLeft.then((f) => f()); };
  }, []);
  // A task that has ended on a question needs the person, but nothing runs: no Stop, and the ask box stays.
  const working = cardWorking(m);
  // Putting aside what an agent waited on the person for (Cancel on a plan, Close on an answer): Home lets it rest, and
  // asks the engine to, so the island and the character hear it too. Never while something else waits on the person for
  // it (model.ts releasable), and the engine never stops anything for it.
  const putAside = (agent: string | undefined, planToo = false) => { if (agent && releasable(m, agent, planToo)) void send(releaseAgent(agent)); };
  // The practice took over a problem Find found (it shows it, with Fix it with me): the agent Find left waiting is put
  // aside, so the practice's own buttons can be pressed.
  const hand = foundHandsOver(m, project);
  useEffect(() => { if (hand) void send(releaseAgent(hand)); }, [hand]);
  // A task that kept going in the folder before ended waiting on the person (its question cannot be answered here, since
  // its receipt is not shown): it is put aside too.
  const awayRest = Object.keys(m.away).filter((a) => releasable(m, a)).join("|");
  useEffect(() => { for (const a of awayRest.split("|").filter(Boolean)) void send(releaseAgent(a)); }, [awayRest]);
  // Make something with no project open, or with Make it in a new folder ticked (F23, M14 Part 1): the shell makes a new
  // folder named after the words, opens it as the project, and starts a plan (Start and Plan it) or Look it up there. The
  // engine never makes the folder. A refusal puts the words back, never over anything typed since.
  const [newFolder, setNewFolder] = useState(false);
  const [madeFolder, setMadeFolder] = useState<string | null>(null);
  // Only with Make it in a new folder ticked (the audit, item 2): with no project open, Return never makes one by itself.
  // The words stay, and one line asks which: the person's own project, or a new one from these words (noProjectFor).
  const inNewFolder = newFolder;
  const [noProjectFor, setNoProjectFor] = useState<NewFolderKind | null>(null);
  useEffect(() => { if (project) setNoProjectFor(null); }, [project]);
  const startNew = (kind: NewFolderKind) => {
    const words = box.current?.value ?? "";
    const c = newFolderTask(kind, words, off);
    if (!c) return;
    // Something to build is a plan, which is Flow's: with Flow off the words stay and the box says why (the shell refuses
    // it too, and makes nothing).
    if (kind === "build" && !toolOn("drive")) { dispatch({ type: "app.notice", message: offLine() }); return; }
    // Never a new folder while something works or waits on the person in this one: the words stay, and the box says why.
    if (isBusy(m)) { dispatch({ type: "app.notice", message: S.newFolder.busy }); return; }
    // Added files never go with a plan or Look it up, and a new folder clears them, so they are never dropped silently.
    if (attachedNow.current.length > 0) { dispatch({ type: "app.notice", message: S.newFolder.noFiles }); return; }
    sentFromBox(kind === "build" ? "plan" : "research");
    dispatch({ type: "ui.undoClosed" });
    dispatch({ type: kind === "build" ? "ui.planRequested" : "ui.researchRequested" });
    const wasOff = off;
    setMadeFolder(null);
    void invoke("start_in_new_folder", { cmd: c }).then((p) => setMadeFolder(String(p)), (e) => {
      const r = putBack<Attached>({ prompt: words, attached: [], off: wasOff }, { text: box.current?.value ?? "", attached: [] });
      if (r.text !== undefined) { offNow.current = !!r.off; setOff(!!r.off); setBox(r.text); }
      explainRefusal(e);
    });
    setOff(offRecordAtStart()); clearBox(); setNewFolder(false);
  };
  const submit = () => {
    const prompt = box.current?.value.trim() ?? "";
    // QA1: a send the engine has not answered yet holds the next one, and with fixing off nothing is sent (F29).
    const route = askRoute({ prompt, project, newFolder, working, starting: !!sent.current || !!nowModel.current.sending, fixOff: nowModel.current.connected === "none" });
    if (route === "fixOff") { needWords(S.askFixOff); return; }
    if (route === "newFolder") { startNew("build"); return; }
    if (route === "needWords") { needWords(S.typeFirst); return; }
    if (route === "chooseProject") { setNoProjectFor("build"); return; }
    if (route === "busy") { needWords(S.askBusy); return; }
    // A task is Flow's. With Flow off the words stay in the box and the box says why, instead of bouncing silently (the ask
    // box is core, so it stays; Enter and hold to talk both come through here).
    if (!toolOn("drive")) { dispatch({ type: "app.notice", message: offLine() }); return; }
    // The engine checks what goes with the request again and refuses all of it if anything is off. That check runs here
    // first, so a request it would refuse is never sent, and nothing is cleared.
    const added = forRequest(attachedNow.current);
    if ("error" in checkAttachments(added)) { setAttachNotes([S.attachCannotSend]); return; }
    // M75: a vague ask with nothing added shows choices built from what is known here; the words stay in the box.
    if (setting("ask.choices") !== false && !attachedNow.current.length && isVague(prompt)) { setVague(vagueChoices(prompt, vagueStateOf(m, project))); return; }
    setVague(null);
    // Feel round 3 (19 Nov 2026): in the small chat, the ask shows as the person's bubble the moment it is sent, with
    // Squibby's working dots under it, until the engine's own task takes its place (notchChat.tsx pending).
    if (chat) setChatSent(prompt);
    sendTask(prompt);
  };
  const [chatSent, setChatSent] = useState<string | null>(null);
  useEffect(() => { if (!chat) setChatSent(null); }, [chat]);
  // M75 (shortlist 10): a vague ask gets choices first; nothing runs until one is tapped (rule 13).
  const [vague, setVague] = useState<VagueChoice[] | null>(null);
  // M82: the words handed to the hand off card (a new press opens a new card).
  const [handoff, setHandoff] = useState<{ words: string; n: number } | null>(null);
  // M96: the small chat opens out to all of Home (its expand button, its Settings button, or something that needs a card of
  // its own: chatHolds). The shell grows Home's shape to the size in force in the same window (main.rs home_expand).
  // The words typed in the chat's field move into Home's own box first, so nothing typed is lost.
  const openOut = () => {
    const was = chatBox.current, home = homeBox.current;
    if (was && home && was.value) { home.value = was.value; was.value = ""; }
    setChat(false); void invoke("home_expand").catch(() => {});
  };
  // QA1: the chat went (closed, or opened out): words left in its field move into Home's own box and are kept as the draft.
  useLayoutEffect(() => {
    if (chat) return;
    const was = chatLast.current, home = homeBox.current;
    chatLast.current = null;
    if (was && was.value.trim() && home && !home.value) { home.value = was.value; keepDraft(was.value); }
    if (was) was.value = "";
  }, [chat]);
  // M112 (the founder's glitch): the chat opens at the top of Home, never scrolled down to the parts hidden under it.
  useLayoutEffect(() => { if (chat && root.current) root.current.scrollTop = 0; }, [chat]);
  // And Home's draft moves into the chat's field as it opens.
  useLayoutEffect(() => {
    const now = chatBox.current, was = homeBox.current;
    if (!chat || !now || !was || !was.value) return;
    now.value = was.value; was.value = ""; fitBox();
  }, [chat]);
  // What showed as the chat opened: a notice or a result from before then does not throw it open at once, a new one does
  // (Home draws it: the notice line, the receipt with Undo and See proof). Set in render, so the first check sees it.
  const chatAt = useRef<{ notice: string | null; receipt: Model["receipt"] } | null>(null);
  if (!chat) chatAt.current = null;
  else if (!chatAt.current) chatAt.current = { notice: m.notice, receipt: m.receipt };
  // QA1: Stop everything folds everything away (notchNext "stop"), so its own notice never throws the chat open; and an
  // answer that changed nothing stays in the chat as Squibby's bubble (resultStaysInChat).
  const freshNotice = chat && !!m.notice && m.notice !== S.notConnectedNotice && m.notice !== S.stoppedEverything && m.notice !== chatAt.current?.notice;
  const freshResult = chat && !!m.receipt && m.receipt !== chatAt.current?.receipt && !resultStaysInChat(m.receipt);
  useEffect(() => { if (!chat || m.voice) setMicSaid(null); }, [chat, m.voice]);
  chatHoldsNow.current = () => chatHolds(nowModel.current, { onboarded, vague: !!vague, noProject: !!noProjectFor, handoff: !!handoff, attached: attached.length, freshNotice: false, freshResult: false });
  // QA1: right after Stop everything nothing opens the chat out by itself (the shell is folding Home away): the chat folds.
  const stopSeen = useRef(m.stopped ?? 0), stopUntil = useRef(0);
  useEffect(() => {
    if ((m.stopped ?? 0) !== stopSeen.current) { stopSeen.current = m.stopped ?? 0; stopUntil.current = Date.now() + STOP_FOLD_MS; if (chat) { closeHome(); return; } }
    if (Date.now() < stopUntil.current) return;
    if (chat && !chatHolds(m, { onboarded, vague: !!vague, noProject: !!noProjectFor, handoff: !!handoff, attached: attached.length, freshNotice, freshResult })) openOut();
  }, [chat, m, onboarded, vague, noProjectFor, handoff, attached, freshNotice, freshResult]);
  // QA1: the busy line goes once nothing works any more (it stayed after Stop, under the newest words).
  const busyNow = working || !!m.sending;
  useEffect(() => { setAskHint((h) => askHintNow(h, busyNow)); }, [busyNow]);
  // M83: the hand off waits for the person's AI tool (handoffCard.tsx). (Home drew the character watching while it did;
  // the founder took the character out of the opened Home on 17 Nov 2026.)
  const [, setHandoffWaits] = useState(false);
  const sendTask = (prompt: string) => {
    dispatch({ type: "ui.undoClosed" });
    sentFromBox("task");
    sent.current = { prompt, attached: attachedNow.current, off };
    // Something shows at once (the audit, item 27): the words and Starting, until the engine answers.
    dispatch({ type: "ui.taskSent", words: prompt });
    const added = forRequest(attachedNow.current);
    void sendQuiet(startTask(project, prompt, off, added)).catch((e) => { putBackSent(); explainRefusal(e); }); setOff(offRecordAtStart());
    clearBox(); clearAttached();
  };
  // M89: before a big job (Hand Squibby the job, Rescue), a warning when Claude said the person's limit is close (runway.ts,
  // runway.warnAt). Nothing starts or is saved until a press on the warning.
  const [runwayAsk, setRunwayAsk] = useState<(RunwayAskState & { go: () => void }) | null>(null);
  const runwayGate = (kind: RunwayAskState["kind"], prompt: string, go: () => void, fromSaved?: string) => {
    if (warnBeforeJob(m.runway, Date.now(), setting("runway.warnAt"))) { setRunwayAsk({ kind, prompt, go, ...(fromSaved ? { fromSaved } : {}) }); return; }
    go();
  };
  // The M89 review: a job started from the saved list is already saved, so Save only closes the warning (never a second
  // copy). The words never came from the box (Run it on the hand off card, or the list), so the box is left as it is. A
  // limit hit with no reset from Claude is saved until the end of the wait (resetOrWait), never as "Ready to start".
  const saveForLater = (a: RunwayAskState) => {
    setRunwayAsk(null);
    if (a.fromSaved) return;
    void sendOrExplain(saveJob(project, a.kind, a.prompt, resetOrWait(runwayNow(m.runway, Date.now())))).then(() => dispatch({ type: "app.notice", message: S.m89.saved.savedNote }));
  };
  // The M89 review: a saved job leaves the list only once its task really began (runway.ts savedStartOutcome); refused, or
  // the send itself failed, it stays.
  const savedStarting = useRef<{ id: string; kind: RunwayAskState["kind"] } | null>(null);
  const onSavedEvent = useRef((_: unknown) => {});
  onSavedEvent.current = (payload: unknown) => {
    const s = savedStarting.current;
    if (!s) return;
    const o = savedStartOutcome(payload, s.kind, AGENT);
    if (o === "refused") savedStarting.current = null;
    if (o === "started") { savedStarting.current = null; if (project) void sendQuiet(dropSavedJob(project, s.id)).catch(() => {}); }
  };
  useEffect(() => {
    const off = listen("runner-event", (e) => onSavedEvent.current(e.payload));
    return () => { off.then((f) => f()); };
  }, []);
  useEffect(() => { savedStarting.current = null; }, [project]);
  // A start the shell itself refused never reaches the engine: Hand Squibby the job puts its words back (putBackSent, which
  // forgets the saved job), and Rescue's refusal comes through `refused` as a protocol.error (onSavedEvent).
  const startSaved = (j: SavedJobView, go: () => void) => {
    savedStarting.current = { id: j.id, kind: j.kind };
    go();
  };
  const pickVague = (c: VagueChoice) => {
    pressed();
    setVague(null);
    if (c.kind === "check") { dispatch({ type: "ui.findProblem" }); clearBox(); void sendOrExplain(findProblem(project), () => dispatch({ type: "ui.pointClosed" })); return; }
    if (c.kind === "review") { clearBox(); reviewHandlers.onReview(false); return; }
    if (working) { needWords(S.askBusy); return; }
    if (c.kind === "task" || c.kind === "asTyped") sendTask(c.prompt);
  };
  // The Explain chip: words in the box (an error pasted or typed into Squibby itself) are explained the way the explain keys
  // explain a selection (errhelp.rs typed). Nothing is read from another app here: that still needs the keys (rule 5). With
  // the box empty it says how, in a line that can be closed.
  const explainFromBox = () => {
    pressed();
    const q = box.current?.value.trim() ?? "";
    if (q.length < 3) { needWords(explainBoxHint(keys)); return; }
    setAskHint(null);
    void invoke("eh_typed", { text: q }).then(() => clearBox(), (e) => { if (String(e) === "tooShort") needWords(S.explainChipHintNoKeys); });
  };
  // The words from hold to talk send through this, so they always go with the current folder and settings.
  const submitNow = useRef(submit); submitNow.current = submit;
  // The follow up box under a finished task's receipt: shown, sent, and sent by itself from hold to talk (auto send on).
  // M104 review: while a problem the review found is still there, Try again is the one next step, so the box is not offered.
  const followHidden = !!m.receipt && !m.receipt.undone && stillOf(m.receipt.rechecked) > 0 && m.followUp !== "sending";
  followShown.current = show("receipt") && !!m.receipt && canFollowUp(m, project) && groups.on("followUp") && !followHidden;
  useEffect(() => { if (!(canFollowUp(m, project) || m.followUp === "sending")) { setFollowText(""); followFromVoice.current = false; } }, [canFollowUp(m, project) || m.followUp === "sending"]);
  // A follow up asked by voice is answered out loud like any spoken question (Answer out loud); a typed one is not.
  // Try again is always a press, whatever words wait in the box.
  const followSent = (words: boolean) => { followWords.current = words ? followTextNow.current : null; if (words && followFromVoice.current) voiceAsked.current = { kind: "task", at: Date.now() }; else pressed(); followFromVoice.current = false; dispatch({ type: "ui.undoClosed" }); dispatch({ type: "ui.followUpSent" }); followPending.current = true; };
  // A follow up the shell refused never began: the next new task is not a follow up, and the box is free again.
  const followRefused = (e: unknown) => { followPending.current = false; dispatch({ type: "ui.followUpRefused" }); explainRefusal(e); };
  const sendFollowNow = useRef(() => {});
  sendFollowNow.current = () => {
    const c = followUp(project, followText);
    if (!c || m.followUp === "sending" || !followShown.current) return;
    followSent(true); void sendQuiet(c).catch(followRefused); setFollowText("");
  };

  // Which task broke it: earlier saved versions are checked in a private copy; the project itself is never touched.
  const findBreaker = () => { if (!project || !canBisect(m)) return; dispatch({ type: "ui.bisectAsked" }); void sendOrExplain(findBreakingTask(project), () => dispatch({ type: "ui.bisectClosed" })); };
  const rescue = () => {
    if (!project) return;
    pressed();
    dispatch({ type: "ui.undoClosed" });
    dispatch({ type: "ui.planRequested" });
    // The box covers Rescue too. Rescue leaves the words in the box, so the box goes back only as it does when the setting changes.
    void send(diagnose(project, off)); setOff((ticked) => offBoxAfter(ticked, box.current?.value ?? ""));
  };
  // When the improved text is ready, tell the app so Use it can paste it (nothing is stored on disk). It answers which
  // use keys it took for this result, if any, so the line under it names them only when they work. Those keys work in
  // every app, so only while the result, with its change, is on screen (home.ts phArmable), and once for each showing:
  // when it stops showing (Home closed, another tab) they go back, and they are taken again when it shows again.
  const [phArmed, setPhArmed] = useState(true);
  // The shell also gives the keys back after a minute and a half (main.rs arm_now), without a word to the page. So the line
  // under the result names them only while they are held (phKeysUp): from the moment ph_ready takes them until the result
  // stops showing (Home closed, another tab) or the minute and a half is up.
  const [phKeysUp, setPhKeysUp] = useState(false);
  const phKeysTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const phShown = phArmable(m, home.tab, homeOpen);
  const phArmedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!phShown) { setPhKeysUp(false); clearTimeout(phKeysTimer.current); if (phArmedFor.current !== null) { phArmedFor.current = null; void invoke("ph_disarm").catch(() => {}); } return; }
    if (!m.ph?.text || phArmedFor.current === m.ph.text) return;
    phArmedFor.current = m.ph.text;
    void invoke("ph_ready", { text: m.ph.text, handback: m.ph.handback ?? "paste", req: m.ph.req ?? "" }).then((v) => { setPhArmed(armedFor(v)); setPhKeysUp(true); clearTimeout(phKeysTimer.current); phKeysTimer.current = setTimeout(() => setPhKeysUp(false), PH_KEYS_MS); }).catch(() => {});
  }, [m.ph?.stage, m.ph?.text, phShown]);
  // Every way online (Put it online) comes through shipGate: on a plan without Pro it shows the card behind the Pro tag and
  // sends nothing, so the result, its verdict and Undo stay. Must fix 20 (F25, every safety feature on Free): the check
  // before going live (the main button, the chip, the notch, the confirm rows) only checks on this Mac, so it is free.
  const shipGate = (): boolean => { if (!proTag("ship", planNow())) return true; dispatch({ type: "ui.proLimit", reason: "ship" }); return false; };
  const shipIt = (o: { runChecks?: boolean; confirm?: string[] } = {}) => { if (!project) return; dispatch({ type: "ui.planRequested", ship: true }); void send(checkShip(project, { runChecks: true, ...o })); };
  // M87: Why is live broken?, on the person's press only (read only; runner/src/ship/livecheck.ts).
  // M87 review: from says which panel's button was pressed, so the answer opens right below it. In Ready to go live? the
  // site may never have been put online, so the same check carries pre launch words there.
  const askWhyLive = (url?: string, from?: "gates" | "online") => { if (!project) return; dispatch({ type: "ui.whyLiveAsked", project, ...(from ? { from } : {}) }); void send(shipWhyLive(project, url)); };
  const whyLiveButton = (from: "gates" | "online") => project ? <button className="btn" type="button" title={S.whyLive.askHelp} onClick={() => askWhyLive(undefined, from)}>{from === "gates" ? S.whyLive.askBefore : S.whyLive.ask}</button> : null;
  const whyLiveHere = (from: "gates" | "online") => show("ship") && m.whyLive && project && m.whyLive.project === project && (m.whyLive.from ?? "gates") === from && (from === "gates" ? !!m.ship : !!m.shipFlow)
    ? <WhyLivePanel w={m.whyLive} onAgain={(url) => askWhyLive(url)} onClose={() => dispatch({ type: "ui.whyLiveClosed" })} copy={<CopyButton text={whyLiveCopy(m.whyLive, projectName)} label={S.whyLive.copy} />} />
    : null;
  // Where it is drawn when the panel that held its button has since closed: in the gates' place.
  const whyLiveOrphan = show("ship") && m.whyLive && project && m.whyLive.project === project && !((m.whyLive.from ?? "gates") === "gates" ? m.ship : m.shipFlow);
  const shipOnline = () => { if (!project || !shipGate()) return; dispatch({ type: "ui.planRequested", ship: true }); void send(shipPreview(project)); };
  // M58 UI 6: a blocked gate's Fix it, an ordinary checked fix of what it found. No plan request first, so the panel and its
  // found problem stay on screen until the task's first event (its safety copy) takes their place. False when refused.
  const gateFix = (g: Gate): Promise<boolean> => { if (!project) return Promise.resolve(false); let ok = true; dispatch({ type: "ui.undoClosed" }); return sendOrExplain(gateFixCommand(project, g), () => { ok = false; }).then(() => ok); };
  const research = () => {
    if (inNewFolder) { startNew("research"); return; }
    if (!project && (box.current?.value.trim() ?? "")) { setNoProjectFor("research"); return; }
    // With the box empty it says what to type, as Show me and Explain an error do.
    if (!(box.current?.value.trim() ?? "")) { pressed(); needWords(S.researchHint); return; }
    const c = askResearch(project, box.current?.value ?? "", off);
    if (!c || !project) return;
    sentFromBox("research");
    dispatch({ type: "ui.researchRequested" });
    void send(c); setOff(offRecordAtStart());
    clearBox();
  };
  const plan = () => {
    const goal = box.current?.value.trim() ?? "";
    if (goal && inNewFolder) { startNew("build"); return; }
    if (goal && !project) { setNoProjectFor("build"); return; }
    if (!goal) { pressed(); needWords(S.planHint); return; }
    if (!goal || !project) return;
    // At the free fix limit a plan starts nothing: the limit card shows, and the goal stays in the box and the result stays.
    if (atFreeLimit(planNow(), m.proUsage ?? null)) { dispatch({ type: "ui.proLimit", reason: "fixes", resetsOn: m.proUsage?.resetsOn }); return; }
    sentFromBox("plan");
    dispatch({ type: "ui.undoClosed" });
    dispatch({ type: "ui.planRequested" });
    void send(planDrive(project, goal, off)); setOff(offRecordAtStart());
    clearBox();
  };

  const hero = heroWords(m, project, needNow);
  // A practice runs in this folder: Now says so over its headline (M51 polish), so a practice never reads as real work.
  const practiceNow = !!m.practice && m.practice.project === project && !!project;
  // F28, the overhaul spec 4.1: what Now is about, how the project is (from its last check only), and the one main button
  // that status picks (homeHero.ts). The clock moves each second while a job works (its time so far), else twice a minute
  // (Checked 2 hours ago), and only while Home is open.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (!homeOpen) return;
    setClock(Date.now());
    const id = setInterval(() => setClock(Date.now()), working ? 1000 : 30_000);
    return () => clearInterval(id);
  }, [homeOpen, working]);
  // The layout (look.layout, M51): wide, the usual, has the places and the recent work in a list on the left (homeSide.tsx)
  // while it fits (homeLayout.ts sideOn); then the top row has no places of its own. Tall is the one column from before.
  const layout = layoutOf(useSetting("look.layout"));
  const sideFits = sideOn({ layout, text: textSizeFrom(useSetting("display.textSize")), onboarded, tab: home.tab });
  // GLASS (19 Nov 2026, the founder picked direction B): the glass material puts the places in a tablist in the middle of
  // the top, under the notch's black strip with the greeting (glassHome.tsx); the side keeps the recent work. Before keeps
  // everything as it was.
  const glassOn = materialOf(useSetting("look.material")) !== "classic" && onboarded;
  // M145 (4 Dec 2026): with the places as tabs, the side holds the project's recent work and tools, so with no project open it
  // is not drawn; an empty black column beside the work read as broken.
  const side = sideFits && (!glassOn || !!m.folder);
  // What stops any work (the audit, item 12) and changes waiting for a review (item 11): each leads Now when it is there.
  const [claudeSt, setClaudeSt] = useClaudeStatus();
  // F29 (28 Nov 2026): on Squibby's server, is this Mac signed in? Asked as Home opens and after every Google sign in or out.
  const [account, setAccount] = useState<{ managed: boolean; signedIn: boolean } | null>(null);
  useEffect(() => {
    const ask = () => void invoke("account_state").then((v) => { const o = v as { managed?: unknown; signedIn?: unknown } | null; if (o) setAccount({ managed: o.managed === true, signedIn: o.signedIn === true }); }).catch(() => {});
    ask();
    const a = listen("google-changed", ask), b = listen("opened", ask);
    return () => { a.then((f) => f()); b.then((f) => f()); };
  }, []);
  // Feel round 2: the engine has a moment to say hello before Home says it is starting (homeHero.ts HELLO_GRACE_MS).
  const [helloLate, setHelloLate] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setHelloLate(true), HELLO_GRACE_MS); return () => window.clearTimeout(id); }, []);
  const blocker = onboarded ? blockerOf({ connected: m.connected, runnerUp: m.runnerUp, claude: claudeSt?.state ?? null, starting: helloLate && !m.helloSeen, account }) : null;
  const rlead = reviewOn ? reviewLead(m.review, project) : null;
  const mode = homeMode(m, needNow, { blocker, review: rlead });
  const status = homeStatus(m, project, clock);
  // In the wide Home the hero folds to one line while a card that needs a tap shows (item 13). Under a result just in it
  // keeps the project's status, as the tall Home does, and Flowflow stays in its water (the review, 2 Nov 2026: the folded
  // hero said "Fixed and proven" over a card that said it again, and the best moment had no Flowflow).
  const compact = side && heroCompact(m, reviewOn);
  const statusFirst = mode === "rest" || mode === "result";
  // M69 (spec 3.11): one numbered setup list while this Mac is not ready or no project is open; its open step has the one
  // button and the line, so the hero keeps neither then (no message said twice, no two buttons for the same step).
  const setup = onboarded ? setupList({ blocker, project, practiced: practiceRec.rows.some((r) => r.done) }) : null;
  // M98: fixing not switched on is not a setup step, so its line shows over the list too (the list does not say it).
  const heroShown = blocker ? { headline: S.home.blocked[blocker].headline, line: setup && blocker !== "key" ? "" : blockLineFor(blocker, project), detail: undefined, count: undefined }
    : mode === "review" && rlead ? { headline: rlead.headline, line: rlead.line, detail: undefined, count: undefined, friendly: rlead.friendly } : hero;
  // M65, the Instrument look: a status line with its dot over the headline, the orb's ring agreeing with that line, and the
  // footer line under the ask box (homeHero.ts). The page never branches on the style: the tokens show them in Instrument
  // and hide them in Friendly (ui/tokens.css --home-instrument-show, ui/wide.css).
  const heroStatus = heroStatusOf(mode, status, hero.tone, !!rlead?.stop, blocker);
  // M69 step 2: "Checked" only for a check that ran (homeRest.ts checkedAgo), never for a task that stopped before one.
  const foot = homeFoot({ ago: checkedAgo(status, project ? m.history : [], clock) }, undoCan(m, project));
  // M69: the footer line's words now lead the top bar's context line, in every look (homeLayout.ts barContext).
  const barKey = barKeyChord(keys);
  const projectName = project.split("/").filter(Boolean).at(-1) ?? project;
  const askChipList = askChips({
    project,
    // M69 step 2: a review that found a key asks the same question as the instant warning.
    keyWarned: (keyWarned(m.review as typeof m.review) || !!m.review?.result?.reasons.some((x) => x.kind === "secret_in_code" || x.kind === "key_in_page")) && m.review?.project === project,
    reviewOpen: reviewOn,
    errorExplained: m.eh?.stage === "ready" && (!m.eh.project || m.eh.project === project),
    // Review of M98: "Fix what the check found" needs the model, so not while fixing is switched off (homeHero.ts fixOffered).
    checkFound: m.point?.stage === "found" && !m.point.fixing && fixOffered(blocker),
    watchFailing: watchesOf(m.watches, project).filter((w) => w.state === "failing").map((w) => w.kind),
    changedSinceCheck: m.sinceCheck?.project === project && m.sinceCheck.changed,
    needsInstall: m.about?.project === project && m.about.needsInstall,
  });
  // The one way out of a block, or into the review, as the main button.
  // Feel round 2 (19 Nov 2026): with the engine stopped or still starting, the send arrow waits and its tooltip says why.
  // QA1 review: with fixing off (F29) Send can never send, so it is greyed as for a blocked engine, and its name says why.
  // Return still answers with the line under the box (submit's fixOff route).
  const sendWhy = blocker === "engine" || blocker === "starting" ? S.home.blocked[blocker].headline : m.connected === "none" ? S.sendFixOff : null;
  const blockMain = blocker && S.home.blocked[blocker].main ? blocker : null;
  // M98 (F29): fixing not switched on has no Try again; Check my project works without the engine, so it is the button.
  const blockAct = blockMainFor(blocker, project);
  const reviewMain = mode === "review" && rlead?.main === "review";
  const doBlockMain = () => {
    // M98 (F29): fixing not switched on has no button of its own (blockMainFor); only a stopped engine restarts.
    if (blocker === "signIn") { void invoke("google_start", { signin: true, apps: [], label: null }).catch(() => {}); return; }
    if (blocker === "engine" || blocker === "starting") void invoke("restart_engine").catch(() => {});
    else if (blocker === "claude") getClaude(setClaudeSt);
  };
  // The limit card takes the result's place and has its own main button, so Home's main button steps aside while it shows.
  const proLimit = pro.paymentsOn ? m.proLimit ?? null : null;
  const usage = m.proUsage ?? null;
  // M55, adapts to you: the main action follows the kind of app in front (Home follows the app in front) and a task left half
  // way, after what the project needs (homeHero.ts mainChoices).
  const followFront = useSetting("home.followFrontApp");
  const main = proLimit ? null : mainFor(mode, status, (b) => buttonShown(b), { front: frontFollowed(frontKind, followFront), halfWay: halfWay(m, project) });
  const shipTags = proTag("ship", pro);
  // At the free fix limit, Fix it starts nothing and shows the limit card (section 3). Check before going live is free on
  // every plan (must fix 20). The engine refuses the same way (runner/src/plan.ts).
  const doMain = (a: MainAct) => {
    if (a === "fix" && atFreeLimit(pro, usage)) { dispatch({ type: "ui.proLimit", reason: "fixes", resetsOn: usage?.resetsOn }); return; }
    if (a === "shipCheck") { shipIt(); return; }
    if (a === "folder") { pickFolder(); return; }
    // A task left half way carries on as Try again does (the same follow up, told how the last try ended); a terminal in
    // front offers the explainer, as the More ways button does (words in the box, or how to use its keys).
    if (a === "carryOn") { followSent(false); void send(retryTask(project)).catch(followRefused); return; }
    if (a === "explain") { explainFromBox(); return; }
    // Fix it fixes what was found, by the point card's own route (the audit, item 1); only Check my project checks.
    const route = homeFixRoute(nowModel.current, status, project, setting("point.fixWith"));
    if (route === "check") findFromHome(); else fixKnown();
  };
  const lastFree = main === "fix" ? lastFreeLine(pro, usage) : null;
  // More ways (the audit, item 40): each way's one line, with its keys when it has some, as its tooltip and description.
  const [moreDesc, setMoreDesc] = useState("");
  // M55, adapts to you: the ways pressed most come first (usedOften.ts), learned only from real presses here. The order is
  // read as More ways opens and then held, so a way never moves under the pointer while the list is open.
  const usedFirst = useSetting("home.usedOftenFirst") !== false;
  const [wayCounts, setWayCounts] = useState<Counts>(() => readCounts());
  const wayPress = (id: Way, go: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => { notePress(id, { trusted: e.nativeEvent.isTrusted, on: usedFirst }); go(); };
  const tip = (k: keyof typeof S.look.moreHelp, job?: "problem" | "explain" | "showme") => {
    const chord = job ? keys.using[job] : null;
    const said = chord ? chordLabel(chord) : "";
    return said ? `${S.look.moreHelp[k]} (${said})` : S.look.moreHelp[k];
  };
  // Something waits on another place (a practice open in this folder): its next step is the main button on Now, so it is
  // always above the fold (the founder, 2 Nov 2026). The same actions as the practice card's own buttons.
  const needMain = needMainFor(m, needNow, project);
  // The one main button on Now (one per screen): the way out of a block, Review the changes, the status's own, or the next
  // step of what waits elsewhere. None while the hero is folded for a card that needs a tap (the audit, item 13).
  // A result that offers Try again owns the next step (the audit, item 34), so the hero has no main button of its own then.
  const setupAct = (a: "getParts" | "pickFolder" | "practice") => {
    if (a === "getParts") getClaude(setClaudeSt);
    else if (a === "pickFolder") pickFolder();
    else beginPractice(FIRST_PRACTICE);
  };
  // M72 (the walkthrough, item 3): after Stop with changes, Undo what it did leads, in the lead itself (always in view).
  const stoppedUndo = !compact && !setup && !!m.receipt && receiptVerdict(m)?.kind === "stopped" && undoCan(m, project);
  const heroMain: { label: string; go: () => void; status: boolean } | null = compact || setup ? null
    : retryOwnsMain(m, project) ? null
    : blockMain ? { label: S.home.blocked[blockMain].main, go: () => doBlockMain(), status: false }
    : blockAct && buttonShown(MAIN_TOOL[blockAct]!) ? { label: S.home.main[blockAct], go: () => findFromHome(), status: false }
    // M71: one main button per screen. When the review card is right under the lead with its own Review changes, the lead
    // has none of its own (two blue buttons said the same thing).
    : reviewMain ? (show("review") && reviewOn && home.tab === "now" ? null : { label: S.home.reviewMain, go: () => openReview(), status: false })
    : main || needMain ? { label: main ? S.home.main[main] : needMainWords(m, needMain!), go: () => (main ? doMain(main) : doNeedMain()), status: !!main } : null;
  // M69 step 2, Home at rest is never empty (homeRest.ts): the two tone hero from the latest real state, the Last fix and
  // Since then cards (or the practice offer for a project with no fixes yet), and Check it again once it was checked.
  const atRest = mode === "rest" && !blocker;
  const restIn = { project, status, history: project ? m.history : [], reviews: project ? m.reviewHistory ?? [] : [], sinceChanged: !!project && m.sinceCheck?.project === project && m.sinceCheck.changed, pointClear: m.point?.stage === "clear", goLive: goLiveAnswer(m, project), now: clock };
  const restWords = restHero(restIn);
  const restFix = project ? lastFix(restIn.history, clock) : null;
  const restSince = sinceRows({ ...restIn, fix: restFix });
  const restShow = restCards(restIn);
  const restMain = heroMain && atRest && main && heroMain.status ? restMainLabel(main, heroMain.label, restIn) : heroMain?.label ?? "";
  const whereOn = atRest && !!project && toolOn("whereWasI") && restIn.history.length > 0;
  const fixUndo = restFix && project ? historyUndo(m.history, restFix.item, m.undo?.stage === "done" ? m.undo.checkpoint : null) : null;
  // M69 step 2, the review card leads Now when changes found something (reviewHead.ts): Home's own hero steps aside, and the
  // card carries the tag, the two tone headline and the character. The count of what waits shows on Now in the side list.
  const rvHead = home.tab === "now" && show("review") && reviewOn ? reviewHead(m.review) : null;
  const cardLeads = !!rvHead && mode === "review";
  // A place that waits shows a small amber dot, except while Now already carries its next step as the main button (the
  // review, 2 Nov 2026: a practice's Check my project on Now and an amber dot on Learn said the same thing twice, in a
  // second colour).
  const waitsOn: Tab | null = needNow && !(home.tab === "now" && needMain) ? needNow.tab : null;
  const doNeedMain = () => {
    const pr = nowModel.current.practice;
    if (needMain === "practiceStart") practiceFind();
    else if (needMain === "practiceFix" && pr) practiceFix(pr);
    else pickTab("learn");
  };
  // M73 (fluid, item 9): the places Command 1 to 4 open, in the order they are shown.
  const navPlaces: Tab[] = side ? sidePlaces({ learnOn: learnShown() }) : ["now", ...barPlaces({ practiceDone: practiceRec.rows.some((r) => !!r.done), learnWaits: needNow?.tab === "learn", learnOpen: home.tab === "learn", learnOn: learnShown() }).filter((t) => t !== "settings")];
  // M73 (fluid, item 8): what the ask box's list can offer, each by the same arrival the notch's panel uses (so Undo asks
  // first, as everywhere), and the places by name. Review and Undo only when there is something to review or undo.
  const palActions: PaletteAction[] = [
    { id: "find", label: S.notch.quick.check, words: ["test", "scan"] },
    ...(reviewOn && changesWait(m.review) ? [{ id: "review", label: S.notch.quick.review }] : []),
    ...(m.receipt && undoCan(m, project) ? [{ id: "undo", label: S.notch.quick.undo, words: ["revert", "back"] }] : []),
    { id: "shipCheck", label: S.notch.quick.ship, words: ["ship", "publish", "online", "deploy"] },
    ...navPlaces.filter((t) => t !== "now").map((t) => ({ id: t, label: S.home.places[t] })),
    { id: "settings", label: S.home.places.settings, words: ["preferences", "options"] },
  ];
  const palRows: PaletteRow[] = home.tab === "now" && show("ask") && askMode !== "showme" ? paletteRows(palText, palActions, m.history.map((h) => taskName(h.label))) : [];
  const palOn = paletteShown(palRows);
  const palId = `${askId}-pal`;
  const palLook = (r: PaletteRow): { colour: Colour; icon: IconName; words: string } =>
    r.kind === "ask" ? { colour: "blue", icon: "send", words: S.look.palAsk(r.text) }
    : r.kind === "past" ? { colour: "grey", icon: "undo", words: r.text }
    : r.id in PLACE_COLOUR ? { colour: PLACE_COLOUR[r.id as Tab], icon: PLACE_ICON[r.id as Tab], words: r.label }
    : { colour: r.id === "review" || r.id === "undo" ? "orange" : "blue", icon: r.id === "review" ? "eye" : r.id === "undo" ? "undo" : r.id === "shipCheck" ? "shield" : "find", words: r.label };
  const runPal = (r: PaletteRow | undefined) => {
    if (!r) return;
    if (r.kind === "ask") { submit(); return; }
    if (r.kind === "past") { fillBox(r.text); return; }
    clearBox();
    if (r.id === "find" || r.id === "shipCheck" || r.id === "review" || r.id === "undo") onArrival.current?.({ do: r.id });
    else if (r.id === "settings") gear();
    else pickTab(r.id as Tab);
  };
  const places = side ? [] : barPlaces({ practiceDone: practiceRec.rows.some((r) => !!r.done), learnWaits: needNow?.tab === "learn", learnOpen: home.tab === "learn", learnOn: learnShown() });
  // The working card: when this job started (its time so far), and whether it is drawn (Stop lives in it then).
  const jobKey = m.task && working ? `${m.task.agent}:${m.task.checkpoint ?? m.task.label}` : "";
  const jobStart = useRef<{ key: string; at: number } | null>(null);
  if (jobKey && jobStart.current?.key !== jobKey) jobStart.current = { key: jobKey, at: Date.now() };
  const jobShown = home.tab === "now" && !!m.task && working;
  const safeSaid = jobShown && m.task?.checkpoint ? S.fixRun.safeLine : "";
  // M69 step 3: while a fix works with its safety copy kept, the line under the title says so, in place of a line the
  // status already says ("Working" under WORKING).
  // Feel round 2 (19 Nov 2026): while the working card shows, it says the step under way, so the line under the title no
  // longer says it a second time ("Running the tests" twice): only the safety copy line, or nothing. The tag says the
  // card's own step word ("Checking"), never a second word for the same moment ("Working").
  const heroLine = jobShown ? safeSaid : safeSaid && (!heroShown.line || heroLineSaid(heroStatus, heroShown.headline, heroShown.line)) ? safeSaid : heroShown.line;
  const runNow = jobShown && m.task ? runList(m, m.task.proof?.of ?? (Number(setting("work.tries")) || 3)) : null;
  const tagWord = runNow ? S.home.steps[runNow.at - 1] : undefined;
  // M71 (meaning.ts): the lead's meaning, so its tag, its colour and the list's agree. A practice that waits on the person is
  // "Practice ready" in purple, never needs you (the founder, 5 Nov 2026).
  const practiceLead = !!m.practice && !!needNow && needNow.key.startsWith("practice:") && !atRest;
  const leadMeaning = heroMeaning({ mode, tone: hero.tone, status: status.kind, practice: practiceLead ? m.practice!.stage : null, reviewStop: !!rlead?.stop, atRest, restPill: atRest ? restWords.pill : null, blocker });
  // M72 (the engineer's low list): the practice's own short title, never English matched in logic.
  const leadHeadline = leadMeaning === "practice" && heroShown.headline === S.practiceTitle ? S.practiceLeadTitle : heroShown.headline;
  const practiceSkip = practiceLead && m.practice?.stage === "start" && !!m.practice && !workingOn(m);
  // The project menu in the top bar: change the folder, open one from a link, or one used before.
  const folderOptions = [{ id: "change", label: S.home.changeFolder }, { id: "link", label: S.home.openLink },
    ...recent.filter((r) => r !== project).map((r) => ({ id: `r:${r}`, label: r.split("/").filter(Boolean).slice(-2).join("/") }))];
  const pickFromFolderMenu = (id: string) => { if (id === "change") pickFolder(); else if (id === "link") setLinkOpen(true); else if (id.startsWith("r:")) openFolder(id.slice(2)); };
  // A recent fix opens its own receipt: the one on Now when it is the last task, else its row in History.
  const [historyFocus, setHistoryFocus] = useState<number | null>(null);
  // The M103 review: the saved logins row See in History opens at.
  const [askedFocus, setAskedFocus] = useState<string | null>(null);
  useEffect(() => { if (home.tab !== "did") setHistoryFocus(null); }, [home.tab]);
  const openRecent = (i: HistoryItem) => {
    if (m.receipt && i.checkpoint && i.checkpoint === m.receipt.checkpoint) { pickTab("now"); setTimeout(() => root.current?.querySelector(".panel.receipt")?.scrollIntoView({ block: "start" }), 0); return; }
    setHistoryQ(NO_FILTER); setHistoryFocus(i.id); pickTab("did");
  };
  const [putBackShown, setPutBackShown] = useState(false);
  useEffect(() => {
    if (m.undo?.stage !== "done") return;
    // QA1: only an Undo says "Put back as it was"; a Bring back never does.
    if (m.undo.back) return;
    setPutBackShown(true);
    const el = root.current;
    el?.classList.add("putback");
    const settle = setTimeout(() => el?.classList.remove("putback"), 400);
    const id = setTimeout(() => setPutBackShown(false), 2000);
    return () => { clearTimeout(settle); clearTimeout(id); el?.classList.remove("putback"); };
  }, [m.undo?.stage]);
  // QA1: once the fix is brought back the line goes at once.
  useEffect(() => { if (m.receipt?.back) setPutBackShown(false); }, [m.receipt?.back]);
  // About this project shows as a card only when it says something to act on (homeHero.ts aboutWorthACard).
  const aboutCard = aboutWorthACard(m.about, project);
  // The fade above the ask box shows only while there is more work below to scroll to (homeLayout.ts, ui/wide.css).
  useMoreBelow(root);
  const viewTitle = tabName(home.tab);   // M30: Settings is titled Settings; each page carries its own title
  // The result card's landing, the size of its change and its fixed chips (M66; homeFlow.ts, changeSize.ts, resultChips.ts).
  const rcpt = m.receipt;
  if (rcpt && homeOpen && home.tab === "now" && landing.current.lands(rcpt.checkpoint, receiptVerdict(m)?.proven === true)) landedAt.current = { id: rcpt.checkpoint, at: Date.now() };
  const landed = !!rcpt && landedAt.current?.id === rcpt.checkpoint && Date.now() - landedAt.current.at < LAND_HOLD_MS;
  const changeSz = rcpt && !undone ? changeSize(rcpt.changed, rcpt.askWords) : null;
  // M69 (spec 3.4): a failed result leads with the step that failed, its line pointed at, Try again and Copy for my AI.
  const failLead = rcpt && !undone && rcpt.proof === "failed" ? failedStep(m) : null;
  // M69 step 3: over a proven or failed result the hero says the outcome once (homeRest.ts resultHero), at the same size as
  // every other state; the receipt under it then starts with what to do (Keep, Undo) instead of saying it again.
  const rcptVerdict = rcpt && !undone ? receiptVerdict(m) : null;
  // M104: a review's Fix it left one of its problems there: Try again and Undo sit together under the list.
  const recheckStill = !!rcpt && !undone && stillOf(rcpt.rechecked) > 0;
  // M104 review: Not fixed yet with one still there is a failed result too, so the hero says it once (how many are still
  // there) and the receipt's own verdict line and the bar's "Undo is ready" step aside. A problem the rules could not check
  // (Look at it) never lets the hero read as plainly fixed: it is flagged like Not what you asked for (M85).
  const resHero = mode === "result" && home.tab === "now" && rcpt && rcptVerdict && (rcptVerdict.proven || rcpt.proof === "failed" || recheckStill)
    // A review's fix that is not proven names the project ("signup-page is not fixed yet."), never its task words ("The
    // what the review found is not fixed yet.").
    ? resultHero({ project, label: rcpt.rechecked && !rcptVerdict.proven ? "" : m.task?.label ?? "", kind: rcptVerdict.kind === "proven" ? "proven" : rcptVerdict.proven ? "other" : "failed",
      said: rcptVerdict.proven ? proofSentence(m, true) ?? rcptVerdict.line ?? "" : recheckStill ? S.verdict.stillThere(stillOf(rcpt.rechecked)) : failLead?.why ?? "",
      flagged: !!rcpt.flags?.length || !!rcpt.rechecked?.findings.some((f) => f.outcome === "unsure") })
    : null;
  // M69 step 3: the bar's context line says what the hero does not: when it was checked and that Undo is ready only while
  // the hero says neither (at rest and over a result it does), and in the tall Home the kind of project without its folder.
  const barLine = barContext({ project, foot: atRest || resHero ? null : foot, about: m.about, tall: !side });
  const barSaid = barLine.filter((x) => x !== shortPath(project));
  const barStatus = project ? barStatusWords({ tab: home.tab, kind: status.kind, ago: status.ago, working: stopCan(m) }) : "";
  const retryCan = !!rcpt && groups.on("followUp") && canRetry({ ...m, followUp: "idle" }, project);
  const chips: ChipId[] = rcpt ? resultChips({
    changed: rcpt.changed.length, undone, failed: rcpt.proof === "failed",
    busy: chipFixAsk || m.followUp === "sending" || m.undo?.stage === "confirm" || m.undo?.stage === "working",
    canUndo: undoCan(m, project), undoShown: undoCan(m, project),
    explainReady: !!m.explain && m.explain.checkpoint === rcpt.checkpoint,
    // Try again moves from under the follow up box into the chips: it is offered once, here, or as the failing lead's main
    // button when a check failed (M69), and then not again as a chip.
    canFix: retryCan, fixShown: !!failLead && retryCan,
  }) : [];
  const chipDo = (c: ChipId) => {
    const r = nowModel.current.receipt;
    if (!r) return;
    const smooth: ScrollBehavior = reducedMotion() ? "auto" : "smooth";
    switch (c) {
      case "whatChanged": if (r.changedAt && project) pointAt(pointChange(project, r.changedAt, S.changedHere)); else root.current?.querySelector(".panel.receipt .changes")?.scrollIntoView({ block: "nearest", behavior: smooth }); return;
      case "explain": { const d = root.current?.querySelector<HTMLDetailsElement>(".panel.receipt details.explain"); if (d) { d.open = true; d.scrollIntoView({ block: "nearest", behavior: smooth }); } return; }
      case "undo": dispatch({ type: "ui.undoAsked", checkpoint: r.checkpoint }); return;
      case "fix": setChipFixAsk(true); return;
    }
  };
  // A card that waits on the person comes into view when it arrives (the audit, items 11 and 13): an approval, a stuck fix,
  // the agents question, or new changes to review. Only as far as needed, and only while Now is open.
  const waitKey = [m.approvals[0]?.id ?? "", m.stuck ? "stuck" : "", m.agentsAsk ? "agents" : "", reviewOn ? m.review!.batch : "", m.point?.stage === "found" ? "found" : ""].join("|");
  useEffect(() => {
    if (!homeOpen || home.tab !== "now" || waitKey === "||||") return;
    // M66 fix 15: scrolled to, never jumped to; while Home opens it is placed before its content shows (homeFlow.ts).
    const opening = openedAt.current > 0 && performance.now() - openedAt.current < contentAtMs();
    // M71 part 2: only when the card's start is not already in view, so the lead above it never scrolls off (homeFlow.ts).
    const id = setTimeout(() => {
      const el = root.current?.querySelector<HTMLElement>(".ask-card, #home-review, .panel.amber");
      if (!el) return;
      const view = scrollerOf(el).getBoundingClientRect(), at = el.getBoundingClientRect();
      if (!waitNeedsScroll({ cardTop: at.top, viewTop: Math.max(view.top, 0), viewBottom: Math.min(view.bottom, window.innerHeight) })) return;
      el.scrollIntoView?.({ block: "nearest", behavior: waitScroll({ opening, reduced: reducedMotion() }) });
    }, 0);
    return () => clearTimeout(id);
  }, [waitKey, homeOpen, home.tab]);
  // What was checked (M45): while a job works the run list says each check, a failed one too (M69, spec 3.4), so this card
  // shows only for a task that ended with no result card. Under a result its proof ticks say it (runListView.tsx), so the
  // old "Checking the work" card never stays beside a result (the review, 2 Nov 2026: "Running the tests" was said twice).
  const proofTwice = jobShown;
  const proofPanel = show("proof") && !proofTwice && m.task?.proof && m.task.proof.steps.length > 0 && (
        // A failed proof is drawn as failed, never as needing you (amber); its mark sits in a fixed slot, so the title stays on
        // the column of the check rows below it (the audit, item 34).
        <section className="panel proof-panel" data-failed={notDoneReason(m) && !receiptUndone(m.receipt) ? "" : undefined} aria-labelledby={`${checksId}-title`}>
          {/* M45: what was checked, never a verdict of its own (the receipt's result row says that); after an Undo, said as
              what was checked before it. VoiceOver names the panel by this same heading. */}
          <h2 id={`${checksId}-title`}><span className="tone-slot" aria-hidden="true">{notDoneReason(m) && !receiptUndone(m.receipt) && <Icon name="cross" size={16} />}</span>{isFixing(m) ? S.fixing : m.task.proof.steps.some((s) => s.status === "running") ? S.checkingTitle : receiptUndone(m.receipt) ? S.checksBeforeUndo : S.checksTitle}</h2>
          {m.task.proof.steps.map((s) => (
            <div className={`proof ${s.status === "passed" ? "ok" : s.status === "failed" ? "bad" : "wait"}`} key={s.rung}>
              <Icon name={s.status === "passed" ? "tick" : s.status === "failed" ? "cross" : "wait"} size={16} />
              <span>
                {s.label}: {({ running: S.stepRunning, passed: S.stepPassed, failed: S.stepFailed, skipped: S.stepSkipped } as const)[s.status]}
                <CheckDetail parts={checkParts(s)} />
              </span>
            </div>
          ))}
          {triesNote(m) && <div className="line"><b>{triesNote(m)}</b></div>}
          {notDoneLine(m) && !isFixing(m) && !receiptUndone(m.receipt) && <div className="line">{S.notDoneHelp} {notDoneLine(m)}</div>}
        </section>
      );
  // The cards that wait on the person (the agents question, approvals, a stuck fix, a paused plan, a plan to approve). In the
  // tall Home they come right under the hero, before the ask box, where "Your answer goes just below" points (the audit,
  // item 26); in the wide one the ask box is pinned to the bottom, so they lead the work under the hero.
  // M69 step 2: Home at rest under the hero (homeRest.tsx): the Last fix card beside Since then, or the practice offer. Undo
  // on the Last fix is History's own (history.ts historyUndo), with the same question and words.
  const restBlock = () => {
    if (!atRest || home.tab !== "now" || !restShow) return null;
    const practiceRow = restShow === "practice" && groups.groupOn("guide") && !m.practice;
    if (!restFix && !practiceRow) return null;
    const cp = restFix?.item.checkpoint;
    const u = m.undo;
    const fixUndoId = restFix ? `now-fix-undo-${restFix.item.id}` : "";
    // Undo on the last fix is History's own (history.ts historyUndo), with the same question and words, under the list.
    // QA1: Bring back on the last fix after an Undo (its safety copy kept), asked first right under the list.
    const back = restFix ? bringBackOffer(m.history, restFix.item) : null;
    const backAsk = restFix && back && u?.back && u.checkpoint === back.safety ? (<>
        {u.stage === "confirm" && (
          <ConfirmStep className="line now-undo" label={S.bringBackSure} back={fixUndoId} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.bringBackSure}</div>
            <div className="row">
              <button className="btn" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, back.safety)); }}>{S.bringBackYes}</button>
              <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.bringBackNo}</button>
            </div></ConfirmStep>
        )}
        {u.stage === "working" && <div className="line" role="status">{back.fix ? S.bringBackWorking : S.bringBackChangesWorking}</div>}
        {u.stage === "failed" && <UndoFailed u={u} dispatch={dispatch} />}
        {u.stage === "done" && <div className="line" role="status">{u.yours?.length ? S.bringBackExcept(u.yours.length, fileNames(u.yours)) : back.fix ? S.bringBackDone : S.bringBackChangesDone}</div>}
      </>) : null;
    const undoAsk = restFix && cp && u?.checkpoint === cp ? (<>
        {u.stage === "confirm" && (
          <ConfirmStep className="line now-undo" label={S.undoSure} back={fixUndoId} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.undoSure}</div><div>{keepsMine ? S.undoKeeps : S.undoReplaces}</div>{m.receipt?.checkpoint === cp && m.receipt.notesStay?.length ? <div>{S.guard.notesStay(m.receipt.notesStay)}</div> : null}
            <div className="row">
              <button className="btn danger" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, cp)); }}>{S.undoYes}</button>
              <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.undoNo}</button>
            </div></ConfirmStep>
        )}
        {u.stage === "working" && <div className="line" role="status">{S.undoWorking}</div>}
        {u.stage === "failed" && <UndoFailed u={u} dispatch={dispatch} />}
        {u.stage === "done" && <div className="line" role="status">{u.yours?.length ? undoneExcept(u.yours) : S.undone}</div>}
      </>) : null;
    // M71: Now's one list (homeRest.ts nowRows): the last fix and how its check went, then what happened since, at most
    // three rows, each in its meaning's colour. It fills the room under the lead, so Now never has a big empty gap.
    const rows = nowRows({ fix: restFix, since: restFix ? restSince : [], practice: practiceRow, undo: fixUndo === "undo" && !undoBusy(u), bringBack: !undoBusy(u) ? back : null, now: clock, caught: weekOn && project ? m.caught ?? null : null });
    const act = (r: (typeof rows)[number]) => {
      if (r.act === "practice") beginPractice(FIRST_PRACTICE);
      else if (r.act === "open" && r.item) openRecent(r.item);
      else if (r.act === "look") { setHistoryQ(NO_FILTER); pickTab("did"); }
    };
    return (
      <div className="now-list">
        <ListGroup label={S.homeNow.listLabel}>
          {rows.map((r) => r.id === "empty"
            ? <EmptyRow key={r.id} title={r.title} line={r.line} />
            : <ListRow key={r.id} colour={MEANING_COLOUR[r.meaning]} icon={r.icon} title={r.title} line={r.line}
              fact={r.fact} factColour={MEANING_COLOUR[r.meaning]} onOpen={r.act === "practice" ? undefined : () => act(r)} openLabel={`${r.act === "look" ? S.homeNow.look : S.homeNow.open}: ${r.title}`}
              action={r.action === "undo" && cp ? { id: fixUndoId, label: S.homeNow.undo, colour: "orange", onClick: () => dispatch({ type: "ui.undoAsked", checkpoint: cp }) }
                : r.action === "bringBack" && back ? { id: fixUndoId, label: back.fix ? S.bringBack : S.bringBackChanges, colour: "blue", ariaLabel: `${back.fix ? S.bringBack : S.bringBackChanges}: ${r.title}`, onClick: () => dispatch({ type: "ui.bringBackRowAsked", checkpoint: back.safety }) }
                : r.action === "show" ? { label: S.homeNow.look, onClick: () => act(r) }
                : r.action === "start" ? { label: S.homeNow.practiceStart, onClick: () => act(r) } : null} />)}
        </ListGroup>
        {undoAsk}{backAsk}
      </div>
    );
  };
  // M84: Now's calm timeline of today (notchPeek.ts todayLine) under the list, at rest only, instead of empty room. Empty,
  // it says what will appear and offers one action: Connect your AI tools while none is, else all of History.
  const todayBlock = () => {
    if (!atRest || home.tab !== "now" || !project || setup) return null;
    // Feel round 1: the last fix shown in Now's list above is not said a second time here.
    const listShowsFix = !!restShow && !!restFix;
    const entries = todayBesides(todayLine(m, clock), listShowsFix ? restFix!.item.id : null);
    if (!entries) return null;
    // One empty state per screen (feel round 1): while Now's list is drawn above (its practice row and its own empty row
    // say what comes next), an empty Today with nothing to offer is not drawn under it as a second one.
    const listShown = !!restShow && (!!restFix || (restShow === "practice" && groups.groupOn("guide") && !m.practice));
    const act = entries.length > 0 ? null : doneTools && !anyConnected(doneTools)
      ? { label: S.m84.todayEmptyConnect, onClick: () => { setSetPlace("fixing.tools"); pickTab("settings"); } }
      : m.history.length > 0 ? { label: S.m84.todayEmptyAct, onClick: () => { setHistoryQ(NO_FILTER); pickTab("did"); } } : null;
    // An empty Today with its own next step (Connect your AI tools, all of History) stays: that step is said nowhere else.
    if (entries.length === 0 && listShown && !act) return null;
    return <TodayLine entries={entries} act={act} />;
  };
  const today = todayBlock();
  // M89 (the review): the jobs saved for after the reset, in Now's own column above Today (never pinned under the ask box,
  // where they pushed Home's own content off screen).
  const savedJobsEl = project && m.savedJobs?.project === project && home.tab === "now" ? <SavedJobsList jobs={m.savedJobs.jobs} now={Date.now()} busy={working}
    onRemove={(j) => void sendQuiet(dropSavedJob(project, j.id)).catch(() => {})}
    onStart={(j) => {
      if (working) return;
      if (j.kind === "rescue") { runwayGate("rescue", "", () => startSaved(j, rescue), j.id); return; }
      if (!toolOn("drive")) { dispatch({ type: "app.notice", message: offLine() }); return; }
      runwayGate("job", j.prompt, () => startSaved(j, () => sendTask(j.prompt)), j.id);
    }} /> : null;
  // M83 Part C: the status strip under the lead (statusStrip.tsx), from the same facts as the notch's panel. At rest, over
  // a result and beside the review card only (while a job works or a question waits, the lead is that). What was caught this week is left to the
  // list when its row is there (nowRows), so it is never said twice.
  const listOwnsCaught = weekOn && !!restFix && restShow !== null;
  // While the review card leads (changes waiting), the strip says the rest; the card says the changes.
  // M84 review: with the side list on and saying the AI tools, the strip leaves them out (a fact is never said twice).
  const sideSaysTools = side && !!project && (() => { const t = sideTools(m, doneTools); return !!t && (t.kind === "tools" || t.kind === "connect"); })();
  // Feel round 1 (18 Nov 2026): while a job works, the line under its name says for how long (Elapsed), from the moment
  // Home first saw it working.
  const workSince = useWorkSince(mode === "working");
  const stripFacts = !setup && project && home.tab === "now" && (atRest || !!resHero || mode === "review") ? homeFacts(listOwnsCaught ? { ...m, caught: null } : m, { now: clock, tools: doneTools }).filter((f) => !(mode === "review" && f.id === "changes") && !(sideSaysTools && f.id === "tools") && !((atRest || !!resHero) && f.id === "check")) : [];
  // Feel round 1 (18 Nov 2026): at rest and over a result the lead's own line says when it was last checked, so the strip
  // does not say it a second time in a bordered card.
  const stripOpen = (id: NotchFactId) => {
    if (id === "changes") openReview();
    else if (id === "tools") { setSetPlace("fixing.tools"); pickTab("settings"); }
    else if (id === "check" || id === "caught") { setHistoryQ(NO_FILTER); pickTab("did"); }
  };
  const urgentCards = show("urgent") && (
<div ref={urgent}>
      {m.agentsAsk && (
        <section className="panel amber" aria-label={S.agentsTitle}>
          <h2>{S.agentsTitle}</h2>
          <div className="line">{S.agentsAsk} {m.agentsAsk.join(" and ")}. {S.agentsAskEnd}</div>
          <div className="row">
            <button className="btn primary" type="button" onClick={() => { void send(answerAgents(project, "yes")); dispatch({ type: "ui.agentsAnswered" }); }}>{S.agentsYes}</button>
            <button className="btn" type="button" data-safe onClick={() => { void send(answerAgents(project, "no")); dispatch({ type: "ui.agentsAnswered" }); }}>{S.agentsNo}</button>
          </div>
        </section>
      )}
      {m.approvals.map((a, i) => { const w = approvalWords(a, project); return (
        <section className="panel amber ask-card" key={a.id} aria-label={S.needsYouTitle}>
          {/* M69 (the YC benchmark spec 3.12): the header names the question ("Squibby needs your OK to add a tool."), one
              plain sentence of why, the exact command behind Show the command, then whether Undo covers it (approvals.ts). */}
          {/* M69 step 3: the first one's question is the page's title above (homeHero.ts heroWords), so it is not said twice. */}
          {(i > 0 || mode !== "question") && <h2>{w.question}</h2>}
          {m.away[a.agent] && <div className="line muted">{S.awayQuestion(folderName(m.away[a.agent]))}</div>}
          <p className="ask-why">{w.why}</p>
          {w.what && <details className="ask-what-fold"><summary>{S.screens.showCommand}</summary><div className="ask-what" role="group" aria-label={S.approval.what}><code>{w.what}</code></div></details>}
          {w.undo && <div className={`line ask-undo${w.canUndo ? "" : " no"}`}>{w.undo}</div>}
          {a.live && <div className="line ask-undo no">{S.approval.liveNote}</div>}
          {/* M45: the choices carry equal weight; the safe one comes first, as in the first run, and keeps the safe mark and
              the keyboard. M85: HeyClicky's three choices where they fit (approvals.ts approvalChoices): Not now, Allow once,
              and Always allow for this project only for a plain read of one file outside the project. */}
          {(() => { const c = approvalChoices(a), f = c.always ? alwaysFile(a.always) : null; return (<>
          {/* M85 review: the file Always allow would always allow, said openly (never only behind Show the command). */}
          {f && <p className="line ask-always">{S.approval.alwaysWhat(f.name, plainPath(f.folder, project))}</p>}
          <div className="row">
            <button className="btn" type="button" data-safe aria-label={`${S.approval.notNow}: ${a.title}`} onClick={() => { void send(answerApproval(a.id, false)); dispatch({ type: "ui.approvalAnswered", approval: a.id }); }}>{S.approval.notNow}</button>
            <button className="btn" type="button" aria-label={`${S.approval.once}: ${a.title}`} onClick={() => { void send(answerApproval(a.id, true)); dispatch({ type: "ui.approvalAnswered", approval: a.id }); }}>{S.approval.once}</button>
            {/* M85 review: the engine adds the one house rule line to the file as it is on disk, then answers; it says
                whether it saved (approval.resolved always), and the notice follows from that. */}
            {f && <button className="btn" type="button" aria-label={`${S.approval.alwaysWhat(f.name, plainPath(f.folder, project))}: ${a.title}`} onClick={() => { void send(answerApproval(a.id, true, "project")); dispatch({ type: "ui.approvalAnswered", approval: a.id }); }}>{S.approval.always}</button>}
          </div></>); })()}
        </section>
      ); })}

      {m.stuck && (
        <section className="panel amber" aria-label={S.stuckTitle}>
          {/* The page's title already says it (homeHero.ts): the card keeps the name for VoiceOver only. */}
          <h2 className="sr">{S.stuckTitle}</h2>
          {m.stuck.agent && m.away[m.stuck.agent] && <div className="line muted">{S.awayQuestion(folderName(m.away[m.stuck.agent]))}</div>}
          <div className="line">{stuckWords(m)}</div>
          {/* M58 (the shortlist, item 4): the try this was, from the check itself, and the fixed ladder, the current rung marked. */}
          {tryCounter(m.task?.proof) && <div className="line muted">{tryCounter(m.task?.proof)}</div>}
          {m.stuck.index === 0 && (
            <ol className="fix-ladder" aria-label={S.fix.ladderLabel}>
              {fixLadder({ rung: stuckRung(m.stuck.options), webSearch: m.stuck.options.some((o) => o.id === "research"), lastWorking: m.stuck.options.some((o) => o.id === "lastWorking") ? (lastWorkingTime(m.lastWorking?.at) ?? "") : null }).map((r) => (
                <li key={r.id} data-current={r.current || undefined}>{r.words}{r.current && <span className="sr"> ({S.fix.ladderNow})</span>}</li>
              ))}
            </ol>
          )}
          {/* The choices right after what happened (the audit, item 13), then why and the check, as the evidence. */}
          {/* Go back to the last working version asks first (rule 10: rolling back needs a tap), then the engine puts the files
              back with its own safety copy and Look deeper plans from there. */}
          {stuckBack && (
            <ConfirmStep className="line" label={S.fix.backSure(lastWorkingTime(m.lastWorking?.at))} back="stuck-lastWorking" onCancel={() => setStuckBack(false)}><div>{S.fix.backSure(lastWorkingTime(m.lastWorking?.at))}</div>
              <div className="row">
                <button className="btn" type="button" onClick={() => { setStuckBack(false); backPlans.current = true; void send(chooseLoop("lastWorking")); dispatch({ type: "ui.stuckAnswered" }); }}>{S.fix.backYes}</button>
                <button className="btn" type="button" data-cancel onClick={() => setStuckBack(false)}>{S.fix.backNo}</button>
              </div></ConfirmStep>
          )}
          <div className="row">
            {!stuckBack && m.stuck.options.map((o, i) => (
              <button key={o.id} id={o.id === "lastWorking" ? "stuck-lastWorking" : undefined} className={`btn ${i === 0 ? "primary" : ""}`} type="button" data-safe={o.id === "stop" || undefined} onClick={() => { if (o.id === "lastWorking") { setStuckBack(true); return; } void send(chooseLoop(o.id as "different" | "stop" | "research")); dispatch({ type: "ui.stuckAnswered" }); }}>{optionWords(o)}</button>
            ))}
            {pointsOnScreen(m.where) && <button className="btn" type="button" onClick={() => pointProblem(project, m.where)}>{S.pointWhere}</button>}
          </div>
          <div className="line muted">{stuckHelpWords(m)}</div>
          {/* M45: the check, one plain sentence, the place, and the raw output only behind Details. */}
          <div className="line"><b>{m.stuck.failure.label}</b><CheckDetail parts={m.stuck.failure.parts} /></div>
        </section>
      )}

      {/* M75: the cost pause. Nothing more runs until a press; Stop everything ends it too (rule 11). No amount (F29). */}
      {m.costPause && (
        <section className="panel amber cost-pause" aria-label={S.costPause.title}>
          <h2 className="sr">{S.costPause.title}</h2>
          <div className="line">{S.costPause.line}</div>
          <div className="row">
            <button className="btn primary" type="button" onClick={() => { void send(chooseCost(m.costPause!.agent, "keep")); }}>{S.costPause.keep}</button>
            <button className="btn" type="button" data-safe onClick={() => { void send(chooseCost(m.costPause!.agent, "stop")); }}>{S.costPause.stop}</button>
            <button className="btn" type="button" onClick={() => { void send(chooseCost(m.costPause!.agent, "undo")); }}>{S.costPause.undo}</button>
          </div>
          <div className="line muted">{S.costPause.undoLine}</div>
        </section>
      )}

      {/* M75 (M58 A4): a sign in wall. The person signs in in a window of their own; Squibby never types or reads a field.
          No answer, or Skip, is not proven (rule 14). */}
      {m.signIn && (
        <section className="panel amber sign-in-turn" aria-label={S.signInTurn.title}>
          <h2 className="sr">{S.signInTurn.title}</h2>
          <div className="line">{m.signIn.stage === "opened" ? S.signInTurn.openedLine : m.signIn.stage === "checking" ? S.signInTurn.checking : m.signIn.stage === "needsBrowser" ? S.signInTurn.needsBrowser : m.signIn.stage === "downloading" ? S.signInTurn.downloading(m.signIn.percent ?? 0) : S.signInTurn.line}</div>
          {m.signIn.stage !== "checking" && (
            <div className="row">
              {m.signIn.stage === "waiting" && <button className="btn primary" type="button" onClick={() => { void send(answerSignIn(m.signIn!.agent, "open")); }}>{S.signInTurn.open}</button>}
              {m.signIn.stage === "opened" && <button className="btn primary" type="button" onClick={() => { void send(answerSignIn(m.signIn!.agent, "continue")); }}>{S.signInTurn.continue}</button>}
              {m.signIn.stage === "needsBrowser" && <button className="btn primary" type="button" onClick={() => { void send(answerSignIn(m.signIn!.agent, "getBrowser")); }}>{S.signInTurn.getBrowser}</button>}
              {m.signIn.stage !== "downloading" && <button className="btn" type="button" data-safe onClick={() => { void send(answerSignIn(m.signIn!.agent, "skip")); }}>{S.signInTurn.skip}</button>}
            </div>
          )}
          <div className="line muted">{S.signInTurn.never}</div>
        </section>
      )}

      {m.paused && (
        <section className="panel amber" aria-label={S.pausedTitle}>
          <h2>{S.pausedTitle}</h2>
          {m.paused.agent && m.away[m.paused.agent] && <div className="line muted">{S.awayQuestion(folderName(m.away[m.paused.agent]))}</div>}
          <div className="line">{pausedWords(m)}</div>
          <div className="line muted">{S.pausedHelp}</div>
          <div className="row"><button className="btn primary" type="button" onClick={() => { void send(resumeDrive()); dispatch({ type: "ui.resumed" }); }}>{S.resume}</button></div>
        </section>
      )}

      {m.plan && (
        <section className="panel amber" aria-label={S.planTitle}>
          <h2>{S.planTitle}</h2>
          <div className="line muted">{S.planHelp}</div>
          {draft.map((t, i) => (
            <div className="row" key={i}>
              <input type="text" value={t} aria-label={`${S.stepOf} ${i + 1}`} onChange={(e) => setDraft(draft.map((x, j) => (j === i ? e.target.value : x)))} />
              <button className="btn" type="button" aria-label={`${S.removeStep} ${S.stepOf.toLowerCase()} ${i + 1}`} onClick={() => { setDraft(draft.filter((_, j) => j !== i)); setTimeout(() => urgent.current?.querySelector<HTMLElement>("input")?.focus(), 0); }}>{S.removeStep}</button>
            </div>
          ))}
          {planCutWords(m) && <div className="line">{planCutWords(m)}</div>}
          <div className="row">
            <button className="btn primary" type="button" disabled={draft.every((s) => !s.trim())} onClick={() => { void send(approvePlan(draft.map((s) => s.trim()).filter(Boolean))); dispatch({ type: "ui.planCancelled" }); }}>{S.planStart}</button>
            <button className="btn" type="button" onClick={() => { putAside(m.plan!.agent, true); dispatch({ type: "ui.planCancelled", release: true }); }}>{S.planCancel}</button>
          </div>
        </section>
      )}

      </div>  );
  const gearWaits = waitsOn === "settings" && home.tab !== "settings";
  const gearButton = <Button key="settings" id={tabId("settings")} kind="icon" className="bar-gear" label={S.home.places.settings} title={S.home.places.settings} onClick={gear}><Icon name="gear" size={16} />{gearWaits && <><span className="tabdot" aria-hidden="true" /><span className="sr">, {S.homeTabWaiting}</span></>}</Button>;
  const barStop = barStopCan(m, home.tab) && <Button kind="secondary" size="sm" className="bar-stop" label={`${S.stop}. ${keyHint("stop", S.look.stopKeys, keys)}`} title={keyHint("stop", S.look.stopKeys, keys)} onClick={() => void stopNow()}><Icon name="stop" size={14} />{S.stop}</Button>;
  const closeButton = <Button kind="icon" className="close" label={S.look.close} title={S.look.close} onClick={() => { player.current.hush(); closeHome(); }}><Icon name="close" size={14} /></Button>;
  return (
    <HomeStage stage={homeStage}>
    <main className={`card home${dragging ? " dropping" : ""}`} ref={root} data-view={home.tab} data-layout={layout} data-chat={chat ? "" : undefined} data-side={side ? "" : undefined} data-tone={hero.tone} data-talking={m.voice?.stage === "listening" ? "" : undefined}
      onPointerDown={(e) => { touch(); void invoke("ui_click", { label: "card:" + (e.target as HTMLElement).tagName }); }}
      onScroll={(e) => { const el = e.currentTarget; el.toggleAttribute("data-scrolled", el.scrollTop > 0); }}
      onDragOver={(e) => { if (!onboarded || !carriesFiles(e.dataTransfer?.types)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; setDragging(true); }}
      onDragLeave={(e) => { if (!e.relatedTarget || !root.current?.contains(e.relatedTarget as Node)) setDragging(false); }}
      onDrop={(e) => { setDragging(false); if (!carriesFiles(e.dataTransfer?.types)) return; e.preventDefault(); if (onboarded) addDropped(e.dataTransfer?.files); }}
      onKeyDown={(e) => {
        // M73 (fluid, item 9): Home's own keys, only once it has the keyboard (homeKeys.ts): Command 1 to 4 the places, Up
        // and Down the one list's rows (only from Home itself or a row: a menu, a field or a choice keeps its own arrows).
        const t = e.target as HTMLElement;
        const hk = homeKey({ key: e.key, meta: e.metaKey, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, composing: composing(e) }, { inField: !(t === e.currentTarget || t.matches?.("button.ui-mrow-main, .ui-mrow-act")), places: navPlaces });
        if (hk && "go" in hk) { e.preventDefault(); pickTab(hk.go); return; }
        if (hk && "ask" in hk) { e.preventDefault(); if (chat) chatBox.current?.focus(); else { pickTab("now"); setTimeout(() => box.current?.focus(), 0); } return; }
        if (hk && "stop" in hk) { if (stopCan(m)) { e.preventDefault(); void stopNow(); } return; }
        if (hk && "undo" in hk) { if (m.receipt && undoCan(m, project)) { e.preventDefault(); pickTab("now"); dispatch({ type: "ui.undoAsked", checkpoint: m.receipt.checkpoint }); } return; }
        if (hk && "rows" in hk) { if (moveRow(hk.rows)) e.preventDefault(); return; } }}>
      {/* M71: Home is one black surface; the rooms' light (data-element, RoomLight) is retired. */}
      {/* GLASS: the black strip with the greeting and the corner buttons, then the tabs, over the whole width and outside
          the content grid, so every place (Settings too) keeps its own layout under it. */}
      {glassOn && !chat && <GlassTop state={m.character} greeting={glassGreeting(m, clock, new Date(clock).getHours())} whole={glassGreetingWhole(m, clock, new Date(clock).getHours())}
        end={<>{barStop}{home.tab !== "settings" && gearButton}{closeButton}</>}>
        <GlassTabs places={navPlaces} tab={home.tab} waits={waitsOn} onPick={pressPlace} />
      </GlassTop>}
      <div className="inner" ref={inner}>
      {/* M96: the small chat out of the notch, only while Home is the small chat; everything else in Home stays laid out but
          hidden until it opens out (black.css), so nothing in it is lost. */}
      {chat && <NotchChat m={m} project={project} greet={hoverGreeting(setting("you.name"), (setting("notch.greet") as string) || undefined)} now={clock} hint={askHint ?? micSaid} boxRef={chatBoxRef} working={working || !!m.sending} sendOff={m.connected === "none" ? S.sendFixOff : null}
        pending={chatSent} state={project ? { words: statusWords({ kind: status.kind, ago: status.ago, working: stopCan(m) }), dot: statusDot(status.kind) } : null}
        talk={{ on: groups.on("talk") && !!keys.using.talk, title: talkKeysLine(keys), label: keys.using.talk ? S.m96.chat.micKeys(chordLabel(keys.using.talk)) : S.m96.chat.mic }}
        stop={stopCan(m) ? { label: `${S.m96.chat.stop}. ${keyHint("stop", S.look.stopKeys, keys)}`, title: keyHint("stop", S.look.stopKeys, keys) } : null} onStop={() => void stopNow()}
        onBubble={(go) => { openOut(); if (go === "review") onArrival.current({ do: "review" }); else pickTab("now"); }}
        onFeed={(key) => { openOut(); onArrival.current({ do: "feed", key }); }}
        onMic={() => { if (keys.using.talk) setMicSaid(S.look.micHint(chordLabel(keys.using.talk))); }}
        onSend={submit} onInput={() => { fitBox(); keepDraft(chatBox.current?.value ?? ""); setAskHint(null); setVague(null); }} onFocus={() => warmSoon()}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !composing(e) && e.currentTarget.value) { e.preventDefault(); e.stopPropagation(); clearBox(); return; }
          if (askKey({ key: e.key, shift: e.shiftKey, alt: e.altKey, meta: e.metaKey, ctrl: e.ctrlKey, composing: composing(e) }) !== "send") return;
          e.preventDefault(); submit();
        }}
        onSettings={() => { openOut(); gear(); }} onExpand={() => { openOut(); pickTab("now"); }} onClose={() => escClose.current()} />}
      {/* The wide Home (look.layout, M51): the places and the recent work in a list on the left, the work beside it. */}
      {side && <HomeSide places={glassOn ? [] : sidePlaces({ learnOn: learnShown() })} settingsFoot={!glassOn} tab={home.tab} waits={waitsOn} recent={sideRecent(project ? m.history : [])} now={clock}
        onPick={pickTab} onSettings={gear} onOpen={openRecent} review={reviewOn && !undoneHere ? m.review : null} onReview={openReview} counts={reviewOn && !undoneHere && reviewHead(m.review) ? { now: reviewHead(m.review)!.count } : undefined}
        tools={project ? sideTools(m, doneTools) : null} onTool={(g) => { if (g.then?.set) { setSetPlace(g.then.set); pickTab("settings"); } else pickTab("now"); }} />}
      <div className="sr" role="status" aria-live="polite" aria-atomic="true">{news}</div>
      {!onboarded && <PartBoundary part="firstRun"><Onboarding doctor={m.doctor} connected={m.connected} keyTested={m.keyTested} project={project} send={send} pickFolder={pickFolder} startPractice={beginPractice} onDone={finishOnboarding}
        point={m.point} approvals={m.approvals} usage={m.proUsage ?? null} firstCheck={firstCheck} answer={answerFromFirstRun} fixFound={() => setTimeout(fixKnown, 0)} cloneLink={cloneLink} copying={copying} cloneNote={m.cloneNote} why={m.error ?? m.notice} /></PartBoundary>}
      {/* The work: one column (in the wide Home, beside the list, with the ask box along its bottom; otherwise no box at all). */}
      {/* GLASS: the content column is the tabs' one panel, labelled by the open tab (none in Settings, which is no tab). */}
      <div className="work" ref={work} id={glassOn ? GLASS_PANEL_ID : undefined} role={glassOn && home.tab !== "settings" ? "tabpanel" : undefined} aria-labelledby={glassOn && home.tab !== "settings" ? glassTabId(home.tab) : undefined}>
      {/* The top bar (F28, the overhaul spec 4.1): on Now, the project's name with a chevron menu (Change folder, Open from a
          link, the folders used before); in a place, a back arrow and its name. On the right, quiet buttons with words
          (Learn only until the first practice is done, History, Memory, Settings), then Close. A place that waits for the
          person has a small dot. A hairline under it. */}
      {onboarded && (
        <header className="bar">
          {/* M69, one layout grammar (the YC benchmark spec 3): the project's status dot before its name, one line of context
              after it (when it was checked, whether Undo is ready, its kind when the folder says so, the folder). M83: the Fix
              it key moved to the foot of the ask box (homeLayout.ts barKeyChord). */}
          {/* M71: the project chip, its dot the project's own state (green works, orange changed, red failing, grey not
              checked; meaning.ts statusDot), with the folder menu inside it. */}
          {/* Feel round 1 (18 Nov 2026): in the tall Home the project row stays on every place (only Settings has its own
              title there), so the row of places never moves when you switch. */}
          {(home.tab === "now" || (!side && home.tab !== "settings")) && <span className="bar-chip">{project && <Dot colour={statusDot(status.kind)} />}<Menu id={linkId} value="" size="sm" label={S.folderLabel} title={project || undefined} placeholder={project ? (project.split("/").filter(Boolean).at(-1) ?? project) : S.look.noProject} options={folderOptions} onChange={pickFromFolderMenu} /></span>}
          {/* Feel round 3 (19 Nov 2026): in the tall Home, off Now, one quiet status after the chip (Now's lead says it there). */}
          {!side && barStatus && <p className="bar-status" data-kind={stopCan(m) ? "working" : status.kind}>{stopCan(m) && <i className="live" aria-hidden="true" />}{barStatus}</p>}
          {/* Feel round 1: the folder's path is the chip's own tooltip, so the line beside it never says it a second time. */}
          {home.tab === "now" && barSaid.length > 0 && <p className="bar-meta" title={barSaid.join(" · ")}>{barSaid.join(" · ")}</p>}
          {home.tab !== "now" && <>
            {/* The tall Home's row of places names the open one and leads back to Now, so the back arrow is only for Settings,
                where that row steps aside (the review, 2 Nov 2026: a back arrow beside the row was a second way to the same place). */}
            {!side && home.tab === "settings" && <button className="back" type="button" aria-label={S.look.back} title={S.look.back} onClick={() => pickTab("now")}><Icon name="back" size={16} />{needNow?.tab === "now" && <><span className="tabdot" aria-hidden="true" /><span className="sr">, {S.homeTabWaiting}</span></>}</button>}
            {/* The tall Home's row of places already names the open one, so its title is for VoiceOver only there (Settings keeps it). */}
            <h1 id="home-title" className={!side && home.tab !== "settings" ? "view-title sr" : "view-title"}>{viewTitle}</h1>
          </>}
          {/* In the wide Home the side list is the one Places landmark, so the bar's buttons are a plain group then (item 51). */}
          {!glassOn && <PlacesBox side={side}>
            {/* M73 (fluid, item 5): one highlight slides between the places of the tall Home's row (ui/parts.tsx PlacesGlide). */}
            {!side && home.tab !== "settings" && <PlacesGlide k={home.tab} colour={PLACE_COLOUR[home.tab]} />}
            {/* While a job runs, Stop is one press away on every place, not only on Now (Now has its own, in the hero or the
                working card). Feel round 2: in the tall Home it sits in the top right corner beside Settings and Close, so the
                row of places never moves under the pointer when a job starts. */}
            {side && barStop}
            {/* In Settings the sidebar is the only way around: the place buttons step back (the spec, 3.1). */}
            {/* The tall Home (M51 polish): Now is a place in the row too, so the open place always shows which it is. */}
            {/* M71: each place with its own colour tile (Now blue, Learn purple, History orange, Memory pink), the open one on
                its soft fill; Settings is a grey gear at the end. */}
            {home.tab !== "settings" && !side && <PlaceButton place="now" label={S.look.now} on={home.tab === "now"} onClick={() => pressPlace("now")} />}
            {home.tab !== "settings" && places.map((t) => {
              const waits = waitsOn === t && t !== home.tab;
              return t === "settings"
                ? (side ? gearButton : null)
                : <PlaceButton key={t} id={tabId(t)} place={t} label={S.home.places[t]} on={t === home.tab} waits={waits} waitsWord={S.homeTabWaiting} onClick={() => pressPlace(placeAfter(home.tab, t))} />;
            })}
            {side && closeButton}
          </PlacesBox>}
          {/* Feel round 1 (the founder, 18 Nov 2026: "take the X button to the side"): in the tall Home, Settings and Close sit
              in the panel's top right corner, on the same edge as the cards, in the first row; the places fill the row under it. */}
          {!side && !glassOn && <div className="bar-end">{barStop}{home.tab !== "settings" && gearButton}{closeButton}</div>}
        </header>
      )}
      {/* Each place sits in its own boundary (must fix 4): a part that fails to draw shows one line and Reload this part,
          and the top bar above still leads everywhere else. */}
      {onboarded && (<PartBoundary part={home.tab} resetKey={home.tab}>
      {/* Now, status first in one column (F28, the overhaul spec 4.1). The founder, 17 Nov 2026: no Flowflow inside the opened
          Home ("I don't want the Flow Flow symbol to be on there"): the character lives on screen and in the notch, so the
          lead and the review card no longer repeat it. At rest and under a result: how the project is, from its last check, and the one main button
          that status picks. While a job works, a question waits or an answer is in: that job's own words. */}
      {/* M71: the lead (ui/parts.tsx Lead): one tag in its meaning's colour (meaning.ts heroMeaning), one headline, one line,
          one main button and at most one quiet one. */}
      <Lead className="hero" wordsClass="hero-words" hidden={home.tab !== "now" || cardLeads} meaning={leadMeaning} labelledBy={home.tab === "now" && !cardLeads ? "home-title" : undefined}
        data={{ "data-mode": mode, "data-rest": atRest ? "" : undefined, "data-tight": compact ? "" : undefined }}
        wordsData={{ "data-line-said": !statusFirst && heroLineSaid(heroStatus, heroShown.headline, heroLine) ? "" : undefined }}>
          {atRest
            ? restWords.pill && <Tag meaning={PILL_MEANING[restWords.pill]} words={restWords.tag ?? S.homeNow.pill[restWords.pill]} />
            : resHero ? <Tag meaning={resHero.pill === "proven" ? "proven" : "problem"} words={S.homeNow.resultPill[resHero.pill]} tick={resHero.pill === "proven"} />
            // Feel round 1: what blocks (no key, a missing part) is its own headline; the check's tag over it said another thing.
            // Feel round 2: a blocker keeps the tag's place, so the lead never changes shape between states.
            : blocker ? <Tag meaning="notChecked" words={S.home.blockedTag[blocker]} />
            : !blocker && statusLineShown(heroStatus, statusFirst ? status.verdict.headline : heroShown.headline) && <Tag meaning={leadMeaning} words={heroStatus === "needs" && leadMeaning !== "question" ? undefined : tagWord ?? S.ui.status[heroStatus]} />}
          {/* data-foot-says: the footer line already says this line (Checked 4 min ago), so Instrument shows it once. */}
          {/* M71: at rest and over a result, the outcome is the headline and the why the one line under it (homeRest.ts). */}
          {atRest
            ? <><Swap k={`r:${restWords.first}`}><h1 id={home.tab === "now" ? "home-title" : undefined} className="ui-lead-title headline rest-head"><span className="rest-first">{restWords.first}</span></h1></Swap>
              {restWords.second && <Swap k={`r2:${restWords.second}`}><p className="ui-lead-line subline rest-second">{restWords.second}</p></Swap>}</>
            : resHero
            ? <><Swap k={`x:${resHero.first}`}><h1 id="home-title" className="ui-lead-title headline rest-head"><span className="rest-first">{resHero.first}</span></h1></Swap>
              {resHero.second && <Swap k={`x2:${resHero.second}`}><p className="ui-lead-line subline rest-second">{resHero.second}</p></Swap>}</>
            : statusFirst
            ? <div className="status-head" data-foot-says={status.sub && !statusSubShown(status.sub, foot) ? "" : undefined}><div id={home.tab === "now" ? "home-title" : undefined} role="heading" aria-level={1}><VerdictLine verdict={status.verdict} size="headline" /></div>{status.sub && <p className="ui-lead-line subline status-sub">{status.sub}</p>}</div>
            : <>
              {/* M66 fix 13, M73: new words cross fade by their key (ui/parts.tsx Swap: the old stay for their exit). */}
              {/* M71: a practice's tag says Practice ready, so its headline drops the "Practice:" in front of it. */}
              <Swap k={`h:${leadHeadline}`}><h1 id={home.tab === "now" ? "home-title" : undefined} className="ui-lead-title headline"><Said text={leadHeadline} friendly={heroShown.friendly?.headline} /></h1></Swap>
              {/* M69 (F29): no cost counts up here any more; Squibby pays. */}
              {/* M69 step 3: while a fix works with its safety copy kept, that is said once, under the title (not in the card). */}
              {(heroLine || !jobShown) && <Swap k={`l:${heroLine}`}><p className={`ui-lead-line subline${heroLine === safeSaid && safeSaid ? " hero-safe" : ""}`}>{heroLine === safeSaid && safeSaid ? safeSaid : <Said text={heroShown.line} friendly={heroShown.friendly?.line} />}{mode === "working" && !jobShown && workSince ? <Elapsed since={workSince} /> : null}</p></Swap>}
              {heroShown.detail && !compact && <p className="subline muted">{heroShown.detail}</p>}
            </>}
          {/* One main button: the way out of a block, Review the changes, the status's own, or the next step elsewhere. None
              while the hero is folded for a card that needs a tap (item 13): that card's own buttons are the ones. */}
          {/* M69 step 3: over a proven or failed result the receipt's own buttons lead (Keep, or Try a different fix). */}
          {(heroMain || whereOn || practiceSkip || stoppedUndo) && !resHero && <div className="hero-main ui-lead-acts">
            {/* After Stop with changes, Undo what it did is the one main button; Carry on steps back to secondary (the review of 5 Nov).
                M72 (the walkthrough, item 3): it sits here, in the lead, so it is in view without scrolling, never under the ask box. */}
            {/* The same id as the receipt's Undo (the confirm's way back): only one of them is ever drawn. */}
            {stoppedUndo && <Button {...{ id: undoId }} kind="primary" size="lg" onClick={() => { if (m.receipt) dispatch({ type: "ui.undoAsked", checkpoint: m.receipt.checkpoint }); }}><Icon name="undo" size={14} />{S.fix.undoWhatItDid}</Button>}
            {heroMain && <Button kind={stoppedUndo ? "secondary" : "primary"} size="lg" onClick={heroMain.go}>{atRest ? restMain : heroMain.label}</Button>}
            {/* M69 step 2: Where was I? beside it at rest, once the project has a log (F21, Flow's own; nothing in the background). */}
            {whereOn && <Button kind="secondary" size="lg" onClick={() => void sendQuiet(whereWasI(project))}>{S.homeNow.whereWasI}</Button>}
            {/* M71: a practice not started yet can be skipped (the same as closing it on Learn); nothing runs yet. */}
            {practiceSkip && !whereOn && <Button kind="secondary" size="lg" onClick={() => dispatch({ type: "ui.practiceClosed" })}>{S.homeNow.skip}</Button>}
          </div>}
          {lastFree && <p className="subline muted pro-last">{lastFree}</p>}
          {/* Stop is in the working card; when something works with no card of its own (a look, an answer being written), here. */}
          {stopCan(m) && !jobShown && mode !== "question" && <div className="hero-main ui-lead-acts"><Button kind="secondary" size="sm" label={`${S.stop}. ${keyHint("stop", S.look.stopKeys, keys)}`} title={keyHint("stop", S.look.stopKeys, keys)} onClick={() => void stopNow()}><Icon name="stop" size={14} />{S.stop}</Button></div>}
      </Lead>
      {stripFacts.length > 0 && <StatusStrip facts={stripFacts} open={stripOpen} places={{ job: S.notch.open, check: S.home.places.did, caught: S.home.places.did, changes: S.notch.quick.review, tools: S.home.places.settings }} />}
      {/* M93: the usage ring, moved here from the notch's hover panel (runwayRing.tsx), on Now whenever Claude has said how full the limit is. */}
      {home.tab === "now" && !setup && <NowRunway m={m} />}
      {setup && home.tab === "now" && <SetupList rows={setup} blocker={blocker} onAct={setupAct} />}
      {/* M82: while no AI tool is connected in this project, one row opens Your AI tools (aiTools.nowRow). */}
      {!setup && project && home.tab === "now" && setting("aiTools.nowRow") !== false && <AiToolsNowRow project={project} shown={atRest} onOpen={() => { setSetPlace("fixing.tools"); pickTab("settings"); }} />}
      {/* The wide Home at rest (M51 polish): the sea goes on down to the ask box, so there is no dead band under the status. */}
      {/* M71: the sea that filled the work under the status is retired (Home is black). */}
          {/* The one ask field, under the status (27 Oct 2026, F28). Only hidden on the other places, never taken away: a draft,
              and the words from hold to talk, stay in it. Return starts; the hold to talk keys sit inside it on the right. */}
      {!side && urgentCards && <div className="view view-lead">{urgentCards}</div>}
          <div className="askwrap" hidden={!show("ask")}>
          {askMode === "showme" && <div className="line" role="status"><b>{S.showMe}:</b> {S.showMeHint} <Button size="sm" onClick={() => setAskMode("task")}>{S.planCancel}</Button></div>}
          <div className="ask">
            <span className="ask-mark" aria-hidden="true"><Icon name="sparkle" size={16} /></span>
            <textarea ref={box} id={askId} rows={1} autoComplete="off" spellCheck={false} placeholder={cardLeads ? S.homeNow.askAbout : S.home.ask} aria-label={cardLeads ? S.homeNow.askAbout : S.home.ask} aria-describedby="ask-keys"
              aria-controls={palOn ? palId : undefined} aria-activedescendant={palOn ? `${palId}-${palAt}` : undefined} aria-autocomplete={palOn ? "list" : undefined}
              onInput={(e) => { fitBox(); keepDraft(e.currentTarget.value); setPalText(e.currentTarget.value); setPalAt(0); setVoiceHint(null); setAskHint(null); setVague(null); if (!e.currentTarget.value) fromVoice.current = false; }}
              onFocus={() => warmSoon()}
              onPaste={(e) => { const fs = pastedFiles(e.clipboardData); if (fs.length > 0) { e.preventDefault(); addDropped(fs); } }}
              onKeyDown={(e) => {
                const plain = !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey && !composing(e);
                // M73 (fluid, items 8 and 9): Up and Down move the list's light (it loops); Escape clears the words first, and
                // only an empty box lets Escape close Home as before.
                if (palOn && plain && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setPalAt((i) => paletteMove(i, palRows.length, e.key === "ArrowDown" ? 1 : -1)); return; }
                if (e.key === "Escape" && plain && e.currentTarget.value) { e.preventDefault(); e.stopPropagation(); clearBox(); return; }
                if (askKey({ key: e.key, shift: e.shiftKey, alt: e.altKey, meta: e.metaKey, ctrl: e.ctrlKey, composing: composing(e) }) !== "send") return;
                e.preventDefault();
                if (palOn && askMode !== "showme" && palAt > 0) { runPal(palRows[palAt]); return; }
                if (askMode === "showme") { const q = box.current?.value.trim() ?? ""; if (q) { sentFromBox("showme"); showMe(q, q, []); setAskMode("task"); clearBox(); } } else submit();
              }} />
            {/* M69 (the YC benchmark spec 3.1): under the words, the open project as a token, up to three example chips from
                what is known about it (askChips.ts; a press fills the box, never sends), the microphone and the round send. */}
            <div className="ask-row">
              {/* M69 step 2: while the review card leads, the token is the place it points at (file and line, never its text). */}
              {project && (cardLeads && rvHead?.pointed
                ? <span className="ask-token" title={S.review.at(rvHead.pointed.file, rvHead.pointed.line)} role="note" aria-label={S.look.askAbout(S.homeNow.tokenLine(rvHead.pointed.file, rvHead.pointed.line))}><span className="ask-token-dot" aria-hidden="true" /><span className="ask-token-name">{S.homeNow.tokenLine(rvHead.pointed.file, rvHead.pointed.line)}</span></span>
                // Feel round 2 (19 Nov 2026): the project chip at the top already names the open project, so the box does not
                // name it a second time (in the wide Home it was cut to "Squibby practice…"); only VoiceOver hears where it goes.
                : <span className="sr" role="note">{S.look.askAbout(projectName)}</span>)}
              {askChipList.map((c) => <button type="button" className="ask-chip" key={c.id} onClick={() => fillBox(c.words)}>{c.words}</button>)}
              {/* M82: hand the job to your AI tool. The words go to the hand off card below; nothing is sent until a press there. */}
              {project && <button type="button" className="ask-chip ask-handoff" title={S.m82.haveAiHelp} onClick={() => { const w = box.current?.value.trim() ?? ""; if (!w) { needWords(S.m82.needWords); return; } setVague(null); setHandoff({ words: w, n: Date.now() }); clearBox(); }}>{S.m82.haveAi}</button>}
              {/* A click may never open the microphone (rule 5): the press says which keys to hold, and the tooltip too. */}
              {groups.on("talk") && keys.using.talk && <Button kind="icon" className="ask-mic" label={S.look.micLabel} title={talkKeysLine(keys)} onClick={() => setAskHint(S.look.micHint(chordLabel(keys.using.talk!)))}><Icon name="mic" size={16} /></Button>}
              {/* While a job works the arrow stays, greyed, so the box keeps its shape (M51 polish); Stop is on the job's card. */}
              {buttonShown("start") && <Button kind="icon" className="send" label={S.look.send} title={sendWhy ?? S.look.send} disabled={working || !!sendWhy} onClick={submit}><Icon name="send" size={16} /></Button>}
            </div>
          </div>
          {/* M73 (fluid, item 8): as you type, the ask with your words first (Return, as always), then the actions whose words
              start with yours and your own past asks. The light follows the pointer and the arrows; a press runs the row the
              way its own button does (anything that changes files still asks first). A past ask fills the box, never sends. */}
          {palOn && <ul className="ask-pal" role="listbox" id={palId} aria-label={S.look.palLabel}>
            {palRows.map((r, i) => {
              const look = palLook(r);
              return <li key={`${r.kind}:${"id" in r ? r.id : r.text}`} id={`${palId}-${i}`} role="option" aria-selected={i === palAt} className="ask-pal-row"
                onPointerEnter={() => setPalAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => runPal(r)}>
                <Tile colour={look.colour} icon={look.icon} size="btn" />
                <span className="ask-pal-words">{look.words}</span>
                {r.kind === "past" && <span className="ask-pal-note">{S.look.palPast}</span>}
                <span className="ask-pal-key" aria-hidden="true">{S.look.palKey}</span>
              </li>;
            })}
          </ul>}
          {/* Return with no project open (item 2): the words wait, and the person says which. The key notice stays as it was. */}
          {noProjectFor && !project && (
            <div className="line ask-choose" role="status">{S.home.noProjectAsk}{" "}
              <Button size="sm" kind="secondary" onClick={() => { setNoProjectFor(null); pickFolder(); }}>{S.home.chooseMine}</Button>{" "}
              <Button size="sm" kind="secondary" onClick={() => { const k = noProjectFor; setNoProjectFor(null); startNew(k); }}>{S.home.startNewFrom}</Button>
            </div>
          )}
          {/* M75: the choices for a vague ask, the M73 chips' look. A tap runs it the way its own button does; more words and
              Return still work. Do it as I typed it is always there. */}
          {vague && (
            <div className="vague-ask" role="group" aria-label={S.vague.title}>
              <div className="line">{S.vague.title} <span className="muted">{S.vague.line}</span></div>
              <div className="ask-row vague-row">
                {vague.map((c) => <button type="button" key={c.id} className={c.kind === "asTyped" ? "ask-chip vague-typed" : "ask-chip"} onClick={() => pickVague(c)}>{c.words}</button>)}
              </div>
            </div>
          )}
          {/* M82: the hand off card (handoffCard.tsx): the clear prompt, then Run it (Claude Code) or Put it in and Copy (another tool). */}
          {handoff && project && <HandoffCard key={handoff.n} project={project} words={handoff.words} onClose={() => setHandoff(null)} onWaiting={setHandoffWaits}
            onRun={(prompt) => { setHandoff(null); if (working) { setBox(prompt); needWords(S.askBusy); return; } if (!toolOn("drive")) { setBox(prompt); dispatch({ type: "app.notice", message: offLine() }); return; } runwayGate("job", prompt, () => sendTask(prompt)); }} />}
          {/* M89: the warning before a big job near the Claude limit, and the jobs saved for after the reset (runwayPanels.tsx). */}
          {runwayAsk && project && <RunwayAsk runway={m.runway} now={Date.now()} offRecord={off} kind={runwayAsk.kind} prompt={runwayAsk.prompt} onClose={() => setRunwayAsk(null)}
            onStart={() => { const go = runwayAsk.go; setRunwayAsk(null); go(); }} onSave={() => saveForLater(runwayAsk)} />}
          {askHint && <div className="line muted" role="status">{askHint} <Button size="sm" onClick={() => { setAskHint(null); box.current?.focus(); }}>{S.ehClose}</Button></div>}
          {voiceHint && <div className="line" role="status">{voiceHint === "screenQuestion" ? S.voiceWaitsScreen : voiceHint === "holdOff" ? S.voiceWaitsHoldOff : S.voiceWaitsLanguage}</div>}
          {dragging && <div className="line drop-line" role="status">{S.attachDrop}</div>}
          {attached.length > 0 && (
            <div className="chips" role="list" aria-label={S.attachTitle}>
              {attached.map((a, i) => (
                <span className="chip" role="listitem" key={`${i}:${a.name}`}>
                  <span className="line">{chipLabel(a)}</span>
                  <Button size="sm" label={S.attachRemove(a.name)} onClick={() => { focusBack(askId); setAttachSaid(S.attachRemoved(a.name)); setAttached((l) => removeFile(l, i)); }}>{S.attachRemoveShort}</Button>
                </span>
              ))}
            </div>
          )}
          {attached.some((a) => a.kind === "image") && <div className="line muted">{S.attachPictureNote}</div>}
          {attached.length > 0 && <div className="line muted">{S.attachStartOnly}</div>}
          <div className="sr" role="status">{attachSaid}</div>
          {attachNotes.map((n, i) => <div className="line" role="status" key={i}>{n}</div>)}
          <div className="sr" id="ask-keys">{S.askKeysHint}</div>
          {/* The invitation to try a tool, only while nothing else is on Now. */}
      {mode === "rest" && (() => { const inv = invitation(setting, working, m.history.some((h) => h.status === "done")); return inv ? <div className="line muted ask-hint" role="note" aria-label={S.groups.tryTitle}>{inv.line}</div> : null; })()}
          {madeFolder && madeFolder === project && <div className="line muted" role="status">{S.newFolder.made(folderName(madeFolder))}</div>}
          {/* Every other way to ask, and the options, behind one quiet line (customizable everything: nothing is dropped). The
              check the main button already offers is not here twice. A ticked option is said on the line that opens them. */}
          {/* M83: the quiet foot under the ask box: More ways to ask on the left and the Fix it key on the right (it was alone
              in the top bar's corner). */}
          {/* Feel round 1: the foot row stays while a job works (More ways to ask steps aside, its room kept), so nothing
              under the ask box jumps when a job starts or ends. */}
          {/* Feel round 3 (19 Nov 2026): while work runs, the foot (More ways to ask, the stuck key) steps aside as one, so it
              never stands lopsided with only its key on the right; the working card has Stop. */}
          {home.tab === "now" && !working && <div className="ask-foot">
          {!working && (
            <details className="more">
              <summary onClick={(e) => { setWayCounts(readCounts()); const d = e.currentTarget.parentElement; setTimeout(() => setMoreDesc(firstWayTip(d)), 0); }}>{S.look.more}{off && <span> · {S.offRecord}</span>}</summary>
              {/* The audit, item 40: every way has its drawing and one line, shown under the ways for the one under the pointer
                  or the keyboard (and as its tooltip, with its keys, so no keycaps crowd the buttons). In the wide Home this
                  opens as a popover over the ask box (ui/wide.css), so the page never jumps. The voice switch lives in
                  Settings, Keys and voice. */}
              <div className="more-pop">
              <div className="more-ways" onMouseOver={(e) => setMoreDesc((e.target as HTMLElement).closest("button")?.title ?? "")} onFocus={(e) => setMoreDesc((e.target as HTMLElement).closest("button")?.title ?? "")} onMouseLeave={(e) => setMoreDesc(firstWayTip(e.currentTarget))}>
                {/* M55, adapts to you: the ways pressed most come first (usedFirst, wayCounts); each press is noted only when the
                    person made it (wayPress). The main action is not here twice. */}
                {orderWays([
                  { id: "find" as const, el: buttonShown("findProblem") && main !== "fix" && main !== "check" && <Button size="sm" key="find" title={tip("find", "problem")} onClick={wayPress("find", findFromHome)}><Icon name="find" size={14} />{S.look.chipFind}</Button> },
                  { id: "safe" as const, el: buttonShown("shipCheck") && main !== "shipCheck" && <Button size="sm" key="safe" title={tip("safe")} onClick={wayPress("safe", () => shipIt())}><Icon name="shield" size={14} />{S.look.chipSafe}</Button> },
                  { id: "explain" as const, el: toolOn("errorHelp") && main !== "explain" && <Button size="sm" key="explain" title={tip("explain", "explain")} onClick={wayPress("explain", explainFromBox)}><Icon name="explain" size={14} />{S.look.chipExplain}</Button> },
                  { id: "showMe" as const, el: buttonShown("showMe") && <Button size="sm" key="showMe" title={tip("showMe", "showme")} onClick={wayPress("showMe", () => { const q = box.current?.value.trim() ?? ""; if (q) { sentFromBox("showme"); showMe(q, q, []); } else { pressed(); needWords(S.showMeHint); } })}><Icon name="pointer" size={14} />{S.look.chipShowMe}</Button> },
                  { id: "plan" as const, el: buttonShown("plan") && <Button size="sm" key="plan" title={tip("plan")} onClick={wayPress("plan", plan)}><Icon name="grid" size={14} />{S.planIt}</Button> },
                  { id: "rescue" as const, el: buttonShown("rescue") && <Button size="sm" key="rescue" title={tip("rescue")} onClick={wayPress("rescue", () => runwayGate("rescue", "", rescue))}><Icon name="wrench" size={14} />{S.rescueIt}</Button> },
                  { id: "research" as const, el: buttonShown("research") && <Button size="sm" key="research" title={tip("research")} onClick={wayPress("research", research)}><Icon name="doc" size={14} />{S.researchIt}</Button> },
                  { id: "online" as const, el: buttonShown("online") && <Button size="sm" key="online" title={tip("online")} onClick={wayPress("online", shipOnline)}><Icon name="send" size={14} />{S.onlineButton}{shipTags && <ProTag />}</Button> },
                  { id: "bisect" as const, el: canBisect(m) && project && buttonShown("whichTask") && <Button size="sm" key="bisect" title={tip("bisect")} onClick={wayPress("bisect", findBreaker)}><Icon name="split" size={14} />{S.bisectButton}</Button> },
                  { id: "drawIt" as const, el: buttonShown("drawIt") && <Button size="sm" key="drawIt" title={tip("drawIt")} disabled={m.diagram?.stage === "asking"} onClick={wayPress("drawIt", () => drawIt(box.current?.value ?? "", m.where ?? undefined))}><Icon name="image" size={14} />{S.drawIt}</Button> },
                ].filter((w) => !!w.el), wayCounts, usedFirst).map((w) => w.el)}
              </div>
              <p className="more-desc muted" aria-hidden="true">{moreDesc || "\u00a0"}</p>
              {/* M69 (spec 3.15): the jobs on top, this request's options under a divider. */}
              <hr className="more-rule" />
              {/* M72 (the walkthrough, item 11): each option a switch with its name and one line on what it does. */}
              <label className="more-opt"><Switch checked={off} onChange={setOff} label={S.offRecord} /><span className="more-opt-words" aria-hidden="true"><span>{S.offRecord}</span><span className="more-opt-line">{S.offRecordLine}</span></span></label>
              {project && <label className="more-opt"><Switch checked={newFolder} onChange={setNewFolder} label={S.newFolder.tick} /><span className="more-opt-words" aria-hidden="true"><span>{S.newFolder.tick}</span><span className="more-opt-line">{S.newFolder.tickLine}</span></span></label>}
              {attached.length === 0 && <div className="muted">{S.attachHint}</div>}
              </div>
            </details>
          )}
          {barKey && <span className="bar-key ask-key"><span className="bar-key-word">{S.look.barKey.before}</span><KeyLabel chord={barKey} label={S.look.barKey.label} /><span className="bar-key-word">{S.look.barKey.after}</span></span>}
          </div>}
          </div>
          {/* About Claude itself (installing, missing, failed): under the ask box, never above it (better-interface review). */}
          {/* M69: never stacked under the setup list, which says the same in its first step. */}
          {!setup && <ClaudeNotice st={claudeSt} setSt={setClaudeSt} />}
      {/* The recent fixes, newest first: each opens its own receipt (the one on Now, or its row in History). At rest they come
          right under the ask field; while a result or an answer is on Now, under it (below, before the folder's notes). */}
      {/* In the tall Home, changes to review come before the recent list (item 11); in the wide one they lead the work below. */}
      {!side && show("review") && reviewOn && <div className="view view-lead"><ReviewCardView r={m.review!} {...reviewHandlers} heroSays={reviewHeroSays(mode, rlead, m.review)} heroHeadline={mode === "review" && !cardLeads ? rlead?.headline : undefined} titleId={cardLeads ? "home-title" : undefined} /></div>}
      {/* M69 step 2: at rest the Last fix and Since then cards take the recent list's place (homeRest.tsx). */}
      {!side && show("ask") && restCards(restIn) && atRest && home.tab === "now" && <div className="view view-lead">{restBlock()}</div>}
      {!side && show("ask") && savedJobsEl && <div className="view view-lead">{savedJobsEl}</div>}
      {!side && show("ask") && today && <div className="view view-lead">{today}</div>}
      {/* About Companion itself (the engine stopped, a notice, an error from something done on any place): on every place. */}
      {show("notes") && <>
      {/* M28: "Not connected" says how to fix it, and the fix is one press away. */}
      {/* M69 (F29, spec 3.11): the not connected line is the setup list's first step now, never a second message or an Add your key. */}
      {m.notice && m.notice !== S.notConnectedNotice && (loginNotice
        // The M103 review: a read of saved logins in the person's own tool says why right here, with the next step, and
        // one press opens History at its row.
        ? <div className="notice login-notice" role="status" data-kind="login" data-outcome={m.guardAsked?.login}>
            <div className="ln-head"><b>{loginNotice.lead}</b> <code className="hist-cmd">{loginNotice.command}</code></div>
            {loginNotice.reason && <div className="ln-why">{loginNotice.reason}</div>}
            <div className="ln-next"><span>{loginNotice.next}</span>
              {home.tab !== "did" && <button className="btn" type="button" onClick={() => { setAskedFocus(loginNotice.command); pickTab("did"); }}>{S.guard.login.seeInHistory}</button>}</div>
          </div>
        : <div className="notice" role="status">{m.notice}</div>)}
      {feedAway && feedAway.project !== project && <div className="notice feed-away" role="status" data-kind="feed-elsewhere">
        <span>{S.m113.elsewhere(feedProjectName(feedAway.project))}</span>
        <Button size="sm" onClick={() => { feedAfterOpen.current = feedAway; openFolder(feedAway.project); }}>{S.m113.openProject(feedProjectName(feedAway.project))}</Button>
      </div>}
      {/* M77: the person's own Claude Code waits for them (the waiting hook): the same line as the notch, with Claude Code's own
          short notice under it, never the question. */}
      {/* M105: Codex waiting says so in its name, with where to answer; no words of its question travel. */}
      {m.claudeWaiting && <div className="notice" role="status" data-kind="claude-waiting" data-tool={waitingTool(m)}><b>{waitingWhy(m, shortProjectName(m.claudeWaiting.project))}.</b> {m.claudeWaiting.message ? `${m.claudeWaiting.message}. ` : ""}{waitingTool(m) === "claude" ? S.guard.waitingLine : S.m105.waitingLine(S.doneSignal.tool[waitingTool(m)])}</div>}
      {updateReady && (
        <div className="notice" role="status">
          <span>{S.homeUpdateReady(updateReady)}</span>{" "}
          <button className="btn" type="button" disabled={!installAllowed(m)} onClick={installUpdate}>{S.updatesInstall}</button>
          {!installAllowed(m) && <div className="line muted">{S.updatesBusy}</div>}
          {updateNote && <div className="line">{updateNote}</div>}
        </div>
      )}
      {/* M28: when the engine has stopped, the fix is one press away, never "quit and open again". */}
      {m.error && <div className="error">{m.error}{!m.runnerUp && <button className="btn fix-it" type="button" onClick={() => void invoke("restart_engine").catch(() => {})}>{S.restartEngine}</button>}</div>}
      </>}
      {/* A place's own panel is a region named by that place; Now is the page itself, never a second region named after its
          headline (the audit, items 37 and 51). */}
      <div className="view" ref={view} role={home.tab !== "now" ? "region" : undefined} id={tabPanelId(home.tab)} aria-labelledby={home.tab !== "now" ? "home-title" : undefined}>
      {side && show("ask") && restBlock()}
      {side && show("ask") && savedJobsEl}
      {side && show("ask") && today}
      {show("whatsNew") && changes && (
        <section className="panel" role="status" aria-label={S.whatsNewTitle(changes.show[0].version)}>
          {changes.show.map((r) => (
            <div key={r.version}>
              <h2>{S.whatsNewTitle(r.version)}</h2>
              {r.lines.map((l, i) => <div className="line" key={i}>{keysIn(l, keys)}</div>)}
            </div>
          ))}
          <div className="row"><button className="btn" type="button" onClick={() => { rememberVersion(changes.remember); setChanges(null); }}>{S.whatsNewClose}</button></div>
        </section>
      )}
      {/* Settings inside Home (F28, T17: the one Settings; the separate window is retired): its own sidebar with search, and
          one page at a time, opened on the last page viewed or on what a deep link names. */}
      {show("settings") && <SettingsView place={setPlace} onPlace={setSetPlace} working={isBusy(m)} practiceBusy={workingOn(m)} project={project} spending={m.spending} usage={usage}
        onClose={() => pickTab("now")} onPracticeList={() => pickTab("learn")} onLesson={(l) => { beginLesson(l, false); }} onStepAside={stepAside}
        onMemory={() => pickTab("memory")} onPickFolder={pickFolder} />}
      {groups.groupOn("guide") && show("practice") && m.practice && m.practice.project === project && practiceOf(m.practice.kind) && (() => {
        const pr = m.practice!, entry = practiceOf(pr.kind)!;
        return <PracticePanel p={pr} entry={entry} folder={project.split("/").filter(Boolean).at(-1) ?? project} keys={keys} checking={m.point?.stage === "checking"} drawing={m.diagram?.stage === "asking"} busy={workingOn(m)}
          nodeFix={nodeMissing(m.doctor)?.fix ?? null} note={practiceNote} next={pr.stage === "done" ? nextPractice(practiceRec, pr.kind) : null}
          undo={m.undo} explain={pr.result && m.explain?.checkpoint === pr.result.checkpoint ? <ExplainBox e={m.explain} key={m.explain.checkpoint} /> : null}
          checks={m.task?.proof?.steps ?? []}
          sendBack={entry.find === "review" ? (m.review ? sendBackCopy(m.review) : practiceKeyCopy(pr.problem)) : ""}
          retry={m.task ? jobStep(m, m.task.proof?.of ?? (Number(setting("work.tries")) || 3)).retry : null}
          act={{
            find: practiceFind,
            fix: () => practiceFix(pr),
            lesson: practiceLesson,
            stopFix: () => { void stopNow(); dispatch({ type: "ui.practiceClosed" }); },
            stopChecks: () => { void stopNow(); dispatch({ type: "ui.practiceStopProving" }); },
            checkAgain: () => dispatch({ type: "ui.practiceProving" }),
            close: () => dispatch({ type: "ui.practiceClosed" }),
            where: (p) => { if (pointsOnScreen(p)) pointProblem(project, p); },
            why: (p) => drawIt("Why did this break?", p.kind === "line" ? { kind: "line", file: p.file, line: p.line, message: p.message } : { message: p.message }),
            showChanged: (at) => pointAt(pointChange(project, at, S.changedHere)),
            showResult: () => pickTab("now"),
            undoAsk: (checkpoint) => dispatch({ type: "ui.undoAsked", checkpoint }),
            undoYes: (checkpoint) => { dispatch({ type: "ui.undoSent" }); void send(undo(project, checkpoint)); },
            undoCancel: () => dispatch({ type: "ui.undoCancelled" }),
            startOver: () => restartPractice(pr.kind),
            remove: () => removePractice(pr.kind),
            next: (id) => beginPractice(id),
            // Back to my project: the folder used before the practice, else the newest of the person's own, else the chooser.
            back: () => { const to = backTo(pr.previous, recent, practiceRec); dispatch({ type: "ui.practiceClosed" }); if (to) openFolder(to); else pickFolder(); },
          }} />;
      })()}
      {/* The recorded first run, again on a press (it costs nothing and changes nothing; firstLook.ts). */}
      {/* M71: the tour is the featured practice card's quiet button (or a row of the list once every practice is done). */}
      {home.tab === "learn" && tour && <section className="panel onboarding look" aria-label={S.firstLook.watch}><FirstLook onGo={() => setTour(false)} /></section>}
      {home.tab === "learn" && !learnShown() && <section className="panel" role="status" aria-label={S.groups.title}><div className="line">{S.groups.learnOff}</div></section>}
      {groups.groupOn("guide") && show("tutor") && toolOn("tutor") && (
        <TutorPanel learned={tutorOn ? m.learned ?? null : m.learned ? { ...m.learned, on: false } : null}
          rows={listRows(practiceRec, m.doctor).map((r) => ({ id: r.entry.id, state: r.state, there: r.there, title: r.title, needsNode: r.needsNode }))}
          lessons={lessonsShown(m.lessons ?? [], project, practiceRec, VERCEL_LESSON_ID)} busy={workingOn(m) || !!practiceOpening}
          act={{ start: beginPractice, open: continuePractice, lesson: (id) => beginLesson(id, false), forget: (kind, part) => void sendQuiet(tutorForget(kind, part)) }}
          featuredBelow={groups.groupOn("guide") && show("practice")} />
      )}
      {groups.groupOn("guide") && show("practice") && (
        <PracticeList rows={listRows(practiceRec, m.doctor)} busy={workingOn(m)} nodeFix={nodeMissing(m.doctor)?.fix ?? null} withoutNode={practiceWithoutNode(m.doctor) && (practiceWithoutNode(m.doctor)!.fix ?? "")} note={m.practice && m.practice.project === project ? "" : practiceNote} damaged={practiceRec.damaged}
          openId={m.practice && m.practice.project === project ? m.practice.kind : null} opening={practiceOpening}
          act={{ start: beginPractice, open: continuePractice, startOver: restartPractice, remove: removePractice }} onTour={home.tab === "learn" && !tour ? () => setTour(true) : undefined}
          missed={groups.groupOn("guide") && show("tutor") && toolOn("tutor") && tutorOn ? tutorMissed(m.learned ?? null, listRows(practiceRec, m.doctor)) : null} />
      )}
      {groups.groupOn("guide") && show("lessons") && !m.walk && (
        <section className="panel" role="status" aria-label={S.lessonsTitle}>
          <h2>{S.lessonsTitle}</h2>
          {/* M69 (spec 3.8): no dead end. With no lesson yet, one calm line on where lessons come from, and no Close. */}
          {lessonsShown(m.lessons ?? [], project, practiceRec, VERCEL_LESSON_ID).length === 0 && <p className="page-caption">{S.screens.lessonsNone}</p>}
          {lessonsShown(m.lessons ?? [], project, practiceRec, VERCEL_LESSON_ID).map((l) => (
            <div className="line" key={l.id}>
              <b>{l.title}</b> <span className="muted">{l.app}</span>
              {l.fromProject && <div className="line muted">{S.lessonFromProject}</div>}
              <div className="row">
                <button className="btn" type="button" aria-label={`${l.saved ? S.lessonContinue : S.lessonStart}: ${l.title}`} onClick={() => beginLesson(l.id, false)}>{l.saved ? S.lessonContinue : S.lessonStart}</button>
                {l.saved && <button className="btn" type="button" onClick={() => beginLesson(l.id, true)}>{S.lessonStartOver}</button>}
              </div>
            </div>
          ))}
          {/* Said once under the list, not under each new lesson (the audit, item 53). */}
          {lessonsShown(m.lessons ?? [], project, practiceRec, VERCEL_LESSON_ID).some((l) => l.status !== "tried") && <div className="line muted">{S.lessonDraft}</div>}
          {lessonsShown(m.lessons ?? [], project, practiceRec, VERCEL_LESSON_ID).length > 0 && <div className="line muted">{S.lessonLooking}</div>}
        </section>
      )}
      {groups.groupOn("guide") && show("walk") && m.walk && (
        <section className={`panel ${m.walk.stage === "help" ? "amber" : ""}`} role="status" aria-label={S.lessonsTitle}>
          <h2>{m.walk.title}</h2>
          {m.walk.stage === "done" && <div className="line">{S.lessonDone}</div>}
          {(m.walk.stage === "step" || m.walk.stage === "asking" || m.walk.stage === "already") && <>
            <div className="line muted">{S.lessonStep(m.walk.index + 1, m.walk.total)}{m.walk.variant === "instead" ? ` · ${S.lessonOther}` : ""}</div>
            <div className="line"><b>{keysIn(m.walk.say, keys)}</b></div>
            {m.walk.link && <div className="row"><OpenButton url={m.walk.link} onNote={setLessonNote} /></div>}
            {m.walk.link && lessonNote && <div className="line" role="status">{lessonNote}</div>}
            {lessonWordsOnly(m) && <div className="line muted">{S.practiceLessonWords}</div>}
          </>}
          {/* Started where the person already is (teach.startWhereYouAre): what was passed by, and the way to do it again. */}
          {m.walk.passed && m.walk.stage !== "done" && m.walk.stage !== "stopped" && (
            <div className="row"><span className="line muted">{S.lessonPassed(m.walk.passed)}</span><button className="btn" type="button" onClick={() => beginLesson(m.walk!.lesson, true)}>{S.lessonDoAgain}</button></div>
          )}
          {(m.walk.stage === "help" || m.walk.stage === "stopped") && <div className="line">{keysIn(m.walk.note ?? "", keys)}</div>}
          {m.walk.stage === "step" && m.walk.note && <div className="line muted">{keysIn(m.walk.note ?? "", keys)}</div>}
          {m.walk.log.length > 0 && (
            <details className="line muted">
              <summary>{S.lessonLogTitle} ({m.walk.log.length})</summary>
              <ol>{m.walk.log.map((h, i) => <li key={i}>{keysIn(h.say, keys)} <span className="muted">({h.how === "skipped" ? S.lessonLogSkipped : S.lessonLogDone})</span></li>)}</ol>
            </details>
          )}
          <div className="row">
            {m.walk.stage === "step" && <>
              {m.walk.stage === "step" && !lessonWordsOnly(m) && <button className="btn" type="button" onClick={() => { const w = m.walk!; staleReq.current = m.showme?.req; void invoke("showme_start", { question: `Where do I click for this: ${w.find}`, allScreens: allScreensOn() }); }}>{S.lessonPoint}</button>}
              {m.showme?.turn && ["pointing", "pointing_roughly", "your_turn_miss"].includes(m.showme.stage) && <button className="btn" type="button" onClick={() => { pressed(); void invoke("do_it_for_me"); }}>{S.doItForMe}</button>}
              <button className="btn primary" type="button" onClick={() => { acted.current = wkKey; afterAct.current = true; clearTimeout(actTimer.current); void send(walkActed(m.walk!.id, "pressed", m.walk!.index)); }}>{S.lessonDid}</button>
            </>}
            {m.walk.stage === "already" && <>
              <div className="line">{S.lessonAlready}</div>
              <button className="btn primary" type="button" onClick={() => void send(walkAnswer(m.walk!.id, true, m.walk!.index))}>{S.lessonAlreadyYes}</button>
              <button className="btn" type="button" onClick={() => void send(walkAnswer(m.walk!.id, false, m.walk!.index))}>{S.lessonAlreadyNo}</button>
            </>}
            {m.walk.stage === "asking" && <>
              <div className="line">{S.lessonWorked}</div>
              <button className="btn primary" type="button" onClick={() => { afterAct.current = true; void send(walkAnswer(m.walk!.id, true, m.walk!.index)); }}>{S.lessonYes}</button>
              <button className="btn" type="button" onClick={() => { afterAct.current = true; void send(walkAnswer(m.walk!.id, false, m.walk!.index)); }}>{S.lessonNo}</button>
            </>}
            {m.walk.stage === "help" && <button className="btn primary" type="button" onClick={() => void send(walkSkip(m.walk!.id, m.walk!.index))}>{S.lessonSkip}</button>}
            {["step", "already", "asking", "help"].includes(m.walk.stage) && <button className="btn" type="button" onClick={() => { void send(walkStop(m.walk!.id)); void invoke("showme_clear"); }}>{S.lessonStop}</button>}
            {["done", "stopped"].includes(m.walk.stage) && <button className="btn" type="button" onClick={() => dispatch({ type: "ui.walkClosed" })}>{S.pointClose}</button>}
          </div>
        </section>
      )}
      {show("diagram") && m.diagram && (
        <section className={`panel ${m.diagram.stage === "none" ? "amber" : ""}`} role="status" aria-label={S.drawTitle}>
          <h2>{S.drawTitle}</h2>
          {m.diagram.stage === "asking" && <div className="line">{S.drawing}</div>}
          {m.diagram.stage === "shown" && <><div className="line"><b>{m.diagram.brokenReason}</b></div><div className="line">{m.diagram.caption}</div><div className="line muted">{setting("drawIt.seconds") === "untilClosed" ? S.drawShownUntilClosed : S.drawShown}</div></>}
          {m.diagram.stage === "none" && <div className="line">{m.diagram.reason}</div>}
          {m.diagram.stage !== "asking" && <div className="row"><button className="btn" type="button" onClick={() => { void invoke("showme_clear"); dispatch({ type: "ui.diagramClosed" }); }}>{S.pointClose}</button></div>}
        </section>
      )}
      {show("about") && aboutCard && m.about && (
        <section className="panel" aria-label={S.aboutTitle}>
          <h2>{S.aboutTitle}</h2>
          <div className="answer">{m.about.about}</div>
          {m.about.notes.map((n, i) => <div className="line" key={i}>{n}</div>)}
          {m.about.needsInstall && !(m.install?.project === project && m.install.stage === "done") && (
            <div className="row">
              <span className="line">{S.aboutNeedsInstall}</span>
              <button className="btn primary" type="button" disabled={m.install?.stage === "installing"} onClick={() => void send(installPackages(project))}>{m.install?.project === project && m.install.stage === "installing" ? S.aboutInstalling : S.aboutInstall}</button>
            </div>
          )}
          {m.install?.project === project && <div className={`line ${m.install.stage === "failed" ? "blocked" : "muted"}`} role="status">{m.install.detail}</div>}
          {m.about.missingCount > 0 && (
            <div className="line">{S.aboutMissing} <b>{m.about.missing.join(", ")}</b>{m.about.missingCount > m.about.missing.length ? ` ${S.andMore.replace("{n}", String(m.about.missingCount - m.about.missing.length))}` : ""}. {m.about.example ? S.aboutMissingExample.replace("{file}", m.about.example) : S.aboutMissingHow}</div>
          )}
          {m.about.missingCount > 0 && !m.walk && <div className="row"><button className="btn" type="button" onClick={() => beginLesson(SETTINGS_LESSON_ID, false)}>{S.aboutSettingsLesson}</button></div>}
          <div className="row"><CopyButton text={aboutCopy(m.about)} label={S.copyAnswer} /><button className="btn" type="button" onClick={() => dispatch({ type: "ui.aboutClosed" })}>{S.onlineClose}</button></div>
        </section>
      )}
      {home.tab === "now" && <DropList drop={drop} />}
      {side && urgentCards}
      {show("promptHelp") && m.ph && (
        <section className="panel amber" aria-label={S.phTitle}>
          <h2>{S.phTitle}</h2>
          {phWords(m) && <div className="line">{phWords(m)}</div>}
          {m.ph.stage === "consent" && (
            <div className="row">
              <button className="btn primary" type="button" onClick={() => void invoke("ph_consent", { choice: "always" })}>{S.phAlways}</button>
              <button className="btn" type="button" onClick={() => void invoke("ph_consent", { choice: "once" })}>{S.phOnce}</button>
              <button className="btn" type="button" onClick={() => void invoke("ph_consent", { choice: "never" })}>{S.phNever}</button>
            </div>
          )}
          {m.ph.stage === "thinking" && m.ph.streaming && <StreamBox text={m.ph.streaming} />}
          {(m.ph.stage === "reading" || m.ph.stage === "thinking") && <div className="row"><button className="btn" type="button" onClick={() => void invoke("ph_dismiss")}>{S.planCancel}</button></div>}
          {m.ph.stage === "ready" && (
            <>
              <div className="answer">{m.ph.diff.map(([op, t], i) => op === "+" ? <ins key={i} className="added"><span className="sr">{S.diffAdded} </span>{t}</ins> : op === "-" ? <del key={i} className="removed"><span className="sr">{S.diffRemoved} </span>{t}</del> : <span key={i}>{t}</span>)}</div>
              {m.ph.handback === "copy" && <div className="line muted">{S.phCopyHint}</div>}
              {m.ph.question && (
                <>
                  <div className="line"><b>{m.ph.question}</b></div>
                  <div className="row">
                    {(m.ph.options ?? []).map((o) => <button key={o} className="btn" type="button" onClick={() => void invoke("ph_answer", { answer: o })}>{o}</button>)}
                    <button className="btn" type="button" onClick={() => void invoke("ph_answer", { answer: "Skip this question and just improve it." })}>{S.phSkip}</button>
                  </div>
                </>
              )}
              <div className="row">
                <button className="btn primary" type="button" onClick={() => void invoke("ph_accept")}>{S.phUse}</button>
                <button className="btn" type="button" onClick={() => void invoke("ph_dismiss")}>{S.phDismiss}</button>
              </div>
              {phKeysUp && <div className="line muted">{acceptHint(phArmed, keys)}</div>}
            </>
          )}
          {(m.ph.stage === "pasted") && <div className="row"><button className="btn" type="button" onClick={() => void invoke("ph_restore")}>{S.phRestore}</button></div>}
          {["refused", "error", "nothing_to_read", "needs_accessibility", "copied", "restored", "pasted"].includes(m.ph.stage) && <div className="row"><button className="btn" type="button" onClick={() => void invoke("ph_dismiss")}>{S.phDismiss}</button></div>}
        </section>
      )}

      {side && show("review") && reviewOn && <ReviewCardView r={m.review!} {...reviewHandlers} heroSays={reviewHeroSays(mode, rlead, m.review)} heroHeadline={mode === "review" && !cardLeads ? rlead?.headline : undefined} titleId={cardLeads ? "home-title" : undefined} />}

      {show("drive") && m.drive && (
        <section className="panel">
          <div className="line">{driveWords(m) ?? `${S.stepOf} ${m.drive.index} of ${m.drive.total}: ${m.drive.title}`}</div>
          {!m.drive.finished && !m.paused && <div className="row"><button className="btn" type="button" onClick={() => void send(pauseDrive())}>{S.pauseNow}</button></div>}
          {m.drive.finished && <div className="row"><button className="btn" type="button" onClick={() => dispatch({ type: "ui.driveClosed" })}>{S.closeFinished}</button></div>}
          {m.stepExplains.map((x) => (
            <div key={x.index}>
              <div className="line muted">{S.stepOf} {x.index}: {x.title}</div>
              <ExplainBox e={x.explain} key={`${x.index}:${x.explain.checkpoint}`} />
            </div>
          ))}
        </section>
      )}

      {show("ship") && m.shipFlow && <OnlineBox f={m.shipFlow} project={project} onClose={() => dispatch({ type: "ui.shipClosed" })} onCheckAgain={() => shipIt()} onLesson={() => beginLesson("vercel-sign-in", false)} dispatch={dispatch} whyLive={m.whyLive ? null : whyLiveButton("online")} />}
      {whyLiveHere("online")}

      {show("ship") && m.ship && (
        // M58 UI 6: the readiness line, each gate's own next step (Fix it, Check again, I checked this myself), and Put it
        // online as the one main button once every gate passed (shipPanels.tsx; shipFinish.ts decides).
        <ShipGatesPanel ship={m.ship as { gates: Gate[]; canShip: boolean }} words={shipWords(m)} online={putOnlineShown(m.ship as { gates: Gate[]; canShip: boolean }, m.practice?.project === project)} practice={m.practice?.project === project}
          onPutOnline={shipOnline} onFix={gateFix} onCheck={() => shipIt()} onConfirm={(id) => shipIt({ confirm: [id] })} onClose={() => dispatch({ type: "ui.shipClosed" })}
          share={project ? <ShareReport id="ship-share" send={send} input={{ project, proof: m.task?.proof ?? null, review: m.review ?? null, ship: m.ship }} /> : null}
          whyLive={m.whyLive ? null : whyLiveButton("gates")}
          money={m.ship.money && project ? (
            <MoneyFinesPart money={m.ship.money} copy={(text, label, name) => <CopyButton text={text} label={label} name={name} />}
              onTold={(_kind, _file, line) => { void sendQuiet(addMemory(project, "project", line, S.money.toldSource)).catch(explainRefusal); }}
              onCheckAgain={() => void send(checkShip(project))} />
          ) : null} />
      )}
      {whyLiveHere("gates")}
      {whyLiveOrphan && m.whyLive && (
        <WhyLivePanel w={m.whyLive} onAgain={(url) => askWhyLive(url)} onClose={() => dispatch({ type: "ui.whyLiveClosed" })} copy={<CopyButton text={whyLiveCopy(m.whyLive, projectName)} label={S.whyLive.copy} />} />
      )}

      {show("research") && m.research && (
        <section className="panel" aria-label={m.research.title}>
          <h2>{m.research.title}</h2>
          <div className="answer">{m.research.answer}</div>
          <div className="line muted"><b>{S.researchNotes}:</b></div>
          {m.research.notes.map((n, i) => <ResearchNote key={i} text={n.text} source={n.source} />)}
          <div className="line muted">{m.research.file ? `${S.researchFiled} ${m.research.file}` : S.researchNotFiled}</div>
          <div className="row"><CopyButton text={researchCopy(m.research)} label={S.copyAnswer} /><button className="btn" type="button" onClick={() => dispatch({ type: "ui.researchClosed" })}>{S.researchClose}</button></div>
        </section>
      )}

      {show("rescue") && m.rescue && (
        <section className="panel" aria-label={S.rescueTitle}>
          <h2>{S.rescueTitle}</h2>
          <div className="answer">{m.rescue.summary}</div>
          {m.rescue.works.length > 0 && <div className="line"><b>{S.rescueWorks}:</b> {m.rescue.works.join("; ")}</div>}
          <div className="line"><b>{S.rescueBroken}:</b> {m.rescue.broken}</div>
          <div className="line muted"><b>{S.rescueChecks}:</b></div>
          {m.rescue.evidence.map((e, i) => <div className={`line ${e.status === "failed" ? "blocked" : "muted"}`} key={i}>{e.label}: {({ running: S.stepRunning, passed: S.stepPassed, failed: S.stepFailed, skipped: S.stepSkipped } as Record<string, string>)[e.status] ?? e.status}<CheckDetail parts={checkParts(e)} /></div>)}
          <div className="row">
            {pointsOnScreen(m.where) && <button className="btn" type="button" onClick={() => pointProblem(project, m.where)}>{S.pointWhere}</button>}
            <CopyButton text={rescueCopy(m.rescue)} label={S.copyAnswer} />
            <button className="btn" type="button" onClick={() => { putAside(m.plan?.agent, true); dispatch({ type: "ui.planCancelled", release: true }); }}>{S.closeFinished}</button>
          </div>
        </section>
      )}

      {/* The working card (F28, the overhaul spec 4.2; M69, the YC benchmark spec 3.4): the job's name is the headline above,
          so here the safety copy, the step under way of four ("2 of 4"), the run list (runList.ts, read only from the
          runner's real states), the time so far, and Stop. A step that was blocked or waits for an OK is said in its own line. */}
      {/* Pro (the payments spec, section 3): the limit card, or the card behind a Pro tag, at the top of the result. Calm, never
          an error: Flowflow keeps its own state, Undo and Stop stay where they are, and Not now closes it. Never with
          payments off. */}
      {show("receipt") && proLimit && <LimitPanel view={proLimit} status={pro} usage={usage} say={(l) => dispatch({ type: "app.notice", message: l })} onClose={() => dispatch({ type: "ui.proLimitClosed" })} />}
      {show("task") && m.task && working && (() => {
        // M58: the limit the engine said for this task (proof.result of), so the counter never guesses; the setting until then.
        const maxTries = m.task.proof?.of ?? (Number(setting("work.tries")) || 3);
        // M69 (spec 3.4): the run list, one row per step, verb first, its live status on the right (runList.ts), and the
        // step under way of the same four as the notch, "2 of 4".
        const rl = runList(m, maxTries)!;
        // M55, live progress: the files changed so far while it fixes, under the change's own row (jobLive.tsx).
        const live = jobLive(m, maxTries);
        const lines = activityNow(m);
        const odd = lines.filter((l) => l.outcome === "blocked" || l.outcome === "denied" || l.outcome === "needs_approval");
        return (
          <section className="panel job" aria-label={m.task.label || S.home.jobLabel}>
            {/* Feel round 2 (19 Nov 2026): the step, how far and the time so far on the left of one line, Stop on the right, on
                one baseline (the time sat alone under the list, the left of the top line was empty). */}
            <div className="job-top">
              {/* Feel round 3 (19 Nov 2026): the lead's tag already says the step ("Checking"), and "3 of 4" counted steps the
                  list did not show, so the card's top line is the time so far and Stop. The step and the count stay for
                  VoiceOver. */}
              <p className="run-count sr" aria-label={rl.say}><span aria-hidden="true">{S.home.steps[rl.at - 1]}{rl.counter ? ` · ${rl.counter}` : ""}</span></p>
              {/* The cost so far is the hero's line (the audit, item 53), so only the time is said here. M55: it ticks a second
                  at a time, and counts up to the time it is when Home comes back after being away, never jumping there. */}
              <p className="job-meta run-time"><span><CountUp value={Math.max(Math.floor(rl.ms / 1000), Math.floor((clock - (jobStart.current?.at ?? clock)) / 1000))} words={clockOnly} step={1} /></span></p>
              {stopCan(m) && <Button kind="secondary" size="sm" label={`${S.stop}. ${keyHint("stop", S.look.stopKeys, keys)}`} title={keyHint("stop", S.look.stopKeys, keys)} onClick={() => void stopNow()}><Icon name="stop" size={14} />{S.stop}</Button>}
            </div>
            {/* M73 (fluid, item 10): a 2 point line that grows only when a real step ends (the step under way, from the
                engine's states, runList.ts), never on a timer. A picture: the step is said in words beside it. */}
            <span className="run-line" aria-hidden="true" style={{ "--run": String(Math.max(0, Math.min(1, (rl.at - 1) / Math.max(1, rl.of)))) } as CSSProperties} />
            <RunRows rows={rl.rows} label={S.fixRun.label} under={live.kind === "files" ? <JobLive view={live} /> : null} />
            {odd.map((l, i) => <div key={i} className="line blocked">{l.outcome === "blocked" ? `${S.blocked}: ` : l.outcome === "denied" ? `${S.denied}: ` : `${S.waiting}: `}{l.words}</div>)}
          </section>
        );
      })()}
      {/* A task that ended with no result card: its last steps, as they ran. */}
      {show("task") && m.task && !working && !m.receipt && m.task.lines.length > 0 && (
        <section className="panel" aria-label={m.task.label || "Task"}>
          {activityNow(m).map((l, i) => {
            const odd = l.outcome === "blocked" || l.outcome === "denied" || l.outcome === "needs_approval";
            return (
              <div key={i} className={`line step ${odd ? "blocked" : "done"}`}>
                {!odd && <Icon name="tick" size={12} />}
                <span>{l.outcome === "blocked" ? `${S.blocked}: ` : l.outcome === "denied" ? `${S.denied}: ` : l.outcome === "needs_approval" ? `${S.waiting}: ` : ""}{l.words}</span>
              </div>
            );
          })}
        </section>
      )}

      {!m.receipt && proofPanel}

      {show("receipt") && m.receipt && (() => {
        // One Undo button for the result, wherever it sits (M69 step 3: at the top of a proven result, in a failed one's
        // lead, else in the row with Replay): the receipt's own question follows on a press, on the same id.
        const undoButton = (words: string) => <Button id={undoId} onClick={() => { if (m.receipt) dispatch({ type: "ui.undoAsked", checkpoint: m.receipt.checkpoint }); }}><Icon name="undo" size={14} />{words}</Button>;
        // M58 (the shortlist, item 9): after Stop, Undo what it did is the one main button, ready. It only asks: the
        // receipt's own question comes first, and nothing is put back without that tap.
        // The same id as undoButton (the confirm's way back): only one of the two is ever drawn.
        const undoMain = () => <Button {...{ id: undoId }} kind="primary" onClick={() => { if (m.receipt) dispatch({ type: "ui.undoAsked", checkpoint: m.receipt.checkpoint }); }}><Icon name="undo" size={14} />{S.fix.undoWhatItDid}</Button>;
        return (
        <section className="panel receipt" data-landed={landed ? "" : undefined} onPointerEnter={() => { overReceipt.current = true; }} onPointerLeave={() => { overReceipt.current = false; }}>
          {/* M143 (the founder's repos lab): a proven result shows its receipt as a real slip over slow moving light, both loaded
              only now (a dynamic import), both still with Reduce Motion. Decoration only: the receipt's words follow as before. */}
          {rcptVerdict?.proven && <div className="fx-proven" aria-hidden="true"><MovingLight tint="proven" /><ReceiptSlip lines={slipLines(S.product, project, m.task?.proof?.steps ?? [])} /></div>}
          {/* M45 and the overhaul spec 4.2: the result first, as the verdict says it, at verdict size. A tick only for a
              proven fix (VerdictLine draws only what verdict.ts said). */}
          {/* M69 (spec 3.4): the proven line says how it was proven, from the checks' own times ("Checked in a browser in 5
              seconds."), when the verdict has no line of its own. */}
          {/* M69 step 3: proven, Keep, Undo and Replay come first, right under the hero that says it (above the fold). */}
          {/* M85 review: Not what you asked for, and Said one thing, ran another, first, in amber, before Keep and Undo: the
              checks say what they say, but the person reads what else happened before choosing to keep it. */}
          {!undone && !!m.receipt.flags?.length && (
            <div className="panel amber receipt-flags" role="note">
              {m.receipt.flags.map((f) => <p key={f.kind} className="receipt-flag"><b>{S.guard.flags[f.kind]}.</b> {plainPath(f.say, project)}</p>)}
            </div>
          )}
          {/* M123: did it do what you asked. Each promise of the ask, kept, not there, or could not check, before Keep. */}
          {!undone && <AskedList ps={m.receipt.promises} say={(t) => plainPath(t, project)} className="panel" />}
          {resHero?.pill === "proven" && (
            <div className="row result-actions receipt-top">
              <Button kind="primary" label={S.fixRun.keepLabel} onClick={() => { const cp = m.receipt?.checkpoint; setKept(cp && undoCan(m, project) ? { checkpoint: cp, n: Date.now() } : null); dispatch({ type: "ui.resultKept" }); }}>{S.homeNow.keep}</Button>
              {undoCan(m, project) && undoButton(S.homeNow.undo)}
              <Replay m={m} id={`${undoId}-replay`} />
            </div>
          )}
          {/* M76: on a proven result, Share report (the go live report) and Walk me through it (the tour of the fix). */}
          {resHero?.pill === "proven" && project && !undone && (
            <div className="row result-more">
              <ShareReport id="result-share" send={send} input={{ project, proof: m.task?.proof ?? null, review: m.review ?? null, ship: m.ship ?? null }} />
              {setting("tour.offer") !== false && <WalkThrough id="result-walk" tour={tourFromReceipt(m.receipt, m.explain)} project={project} onCircle={(st) => { if (st.line && st.lineText) pointAt(pointChange(project, { file: st.file, line: st.line, lineText: st.lineText }, st.what)); }} />}
            </div>
          )}
          {!resHero && (() => { const v = receiptVerdict(m)!, said = v.line || proofSentence(m, v.proven); return (m.receipt.changed.length > 0 || v.kind !== "noChange") && (
            <div className="result-verdict" data-verdict={v.kind}><VerdictLine verdict={v} size="card" sub={said || putBackShown ? <>{said}{putBackShown && <span className="putback-note" role="status">{said ? " " : ""}{S.look.putBack}</span>}</> : undefined} /></div>
          ); })()}
          {/* M69: failing leads with what failed, named, and its line pointed at (as the review card does). */}
          {/* M104 review: with one still there, the review's Try again and Undo (under its list) are the only ones: the failed
              step keeps Copy for my AI, never a second Try again or Undo that does something else. */}
          {failLead && <FailLead f={failLead} retryId="result-chip-fix" retry={retryCan && project && !chipFixAsk && !recheckStill ? () => setChipFixAsk(true) : null} copy={<CopyButton text={failCopy(failLead)} label={S.fixRun.copyForAi} />}
            heroSays={!!resHero && !recheckStill} undo={undoCan(m, project) && !recheckStill ? undoButton(S.fixRun.undoThis) : null} />}
          {/* M104: a review's Fix it: each problem it was asked to fix, checked again by the rules. One still there makes the
              result Not fixed yet (verdict.ts), and Try again fixes only what is left; Undo is in its usual place below. */}
          {!undone && m.receipt.rechecked && <RecheckList r={m.receipt.rechecked} retrying={!!m.receipt.retrying} retry={project ? recheckRetry : null} undo={recheckStill && undoCan(m, project) ? undoButton(S.home.undoFix) : null} />}
          {/* M69 step 3: the before and after pair, as wide as the card, then what was checked. */}
          {m.receipt.visual?.image && !undone && m.undo?.stage !== "working" && <ShotPair before={m.receipt.visual.before} after={m.receipt.visual.image} caption={m.receipt.visual.caption} size="receipt" />}
          {/* The proof right under the verdict it backs (the review, 2 Nov 2026: at the card's foot, Tests pass was behind the
              wide Home's fade). M69: as ticks, with the commands it ran and their exit codes in mono. After an Undo, said
              as what was checked before it. */}
          <div className="receipt-proof">
            <ProofTicks ticks={proofTicks(m)} title={undone ? S.checksBeforeUndo : S.fixRun.ticksLabel} led={!!failLead} />
          </div>
          {/* M73 (fluid, item 10): how long it worked, once the engine has said when it started and ended (never guessed). */}
          {!undone && (() => { const w = workedFor(m.history, m.receipt.checkpoint); return w ? <p className="line muted worked-for">{w}</p> : null; })()}
          {/* M58 (the shortlist, item 8): a sign in wall is the person's turn, never proven, and never typed for them. */}
          {!undone && signInTurn(m.task?.proof?.steps) && <div className="line" role="note">{signInTurn(m.task?.proof?.steps)}</div>}
          {/* M128: the pages this change reaches that the check opened too (a broken one is the failure above). */}
          {!undone && reachedLines(m.task?.proof?.reached).map((t, i) => <p key={`reach-${i}`} className="line muted reached-pages">{t}</p>)}
          {/* M75: a private looking page opened with no sign in, in the fixed finding shape. Worth a look, never a failure. */}
          {!undone && !!m.task?.proof?.privateOpen?.length && <div className="receipt-findings"><FindingList id="receipt-private" items={privateOpenFindings(m.task.proof.privateOpen)} /></div>}
          {m.receipt.picture && !m.receipt.visual && !undone && <div className="line muted">{S.receiptPicturing}</div>}
          {/* Undo right under the verdict (the audit, item 13: after a fix it was below the files, off Home's 480 points).
              Inside the card (4.2): a secondary button, only when the result offers it (homeHero.ts undoCan). The
              receipt's own question follows on a press. "Put back as it was" shows for two seconds once it is done. */}
          {/* M69 (spec 3.4): beside it, Replay what Squibby did, from the steps this task already holds (runList.ts). */}
          {resHero?.pill !== "proven" && ((undoCan(m, project) && !failLead && !recheckStill) || replayRows(m).rows.length > 0) && (
            <div className="row result-actions">
              {/* M72: after Stop, Undo what it did is in the lead (stoppedUndo), so it is not drawn here a second time. M104:
                  nor when a problem is still there after a review's Fix it (Undo is beside Try again). */}
              {receiptVerdict(m)?.kind === "stopped" && undoCan(m, project) && !failLead ? (stoppedUndo ? null : undoMain()) : recheckStill ? null : <>{undoCan(m, project) && !failLead && undoButton(m.receipt.wholePlan ? S.home.undoWholeFix : S.home.undoFix)}</>}
              <Replay m={m} id={`${undoId}-replay`} />
            </div>
          )}
          <h2>{receiptHeading(m.receipt)}</h2>
          {/* After an Undo the answer no longer describes the project, so it goes (the audit, item 36). */}
          {receiptSaid(m) && !undone && (() => { const w = receiptSaid(m)!; return (
            <div className="answer" role={w.help ? "status" : undefined}>
              {/* M39: the result in its own words, as a paragraph; what kind of answer it is, small above it. */}
              <div className="answer-lead">{w.lead}</div>
              <p className="answer-words">{plainPath(w.words, project)}</p>
              {/* M77: words that claim a pass the checks did not give, said plainly under them (rule 14: done means proven). */}
              {m.receipt?.claimedPassed && <div className="line rv-untold">{S.guard.claimedPassed}</div>}
              {w.help && <div className="muted">{w.help}</div>}
            </div>
          ); })()}
          {/* M66 (the shortlist, item 2): how big the change was, from the checkpoint diff, and a plain warning when a small ask
              changed a lot (changeSize.ts). Nothing is said when the lines could not be counted. */}
          {changeSz && <div className="line muted change-size">{changeSz.line}</div>}
          {changeSz?.warn && <div className="line" role="status">{changeSz.warn}</div>}
          {m.receipt.changed.length === 0 ? <div className={receiptHeading(m.receipt) === S.answerTitle ? "line muted" : "line"}>{S.nothingChanged}</div> : <ChangesCard changed={m.receipt.changed} undone={undone} />}
          {m.receipt.notUndoable.length > 0 && <div className="line"><b>{undone ? S.stillThere : S.cannotUndo}:</b> {m.receipt.notUndoable.join("; ")}</div>}
          {/* M77b: the notes for other AI tools that changed while the task ran are memory, not the fix: Undo leaves them. */}
          {m.receipt.notesStay?.length ? <div className="line muted">{S.guard.notesStay(m.receipt.notesStay)}</div> : null}
          {blockedNote(m, project) && <div className="line"><b>{blockedNote(m, project)}</b></div>}
          {/* M69 (F29): Squibby pays for the model, so no cost line under a result. */}
          {m.receipt.gone && <div className="line">{S.receiptGone}</div>}
          <div className="row"><CopyButton text={receiptCopy(m, project)} label={S.copyReceipt} /></div>
          {m.receipt.changedAt && !undone && m.undo?.stage !== "working" && project && !chips.includes("whatChanged") && (
            <div className="row"><button className="btn" type="button" onClick={() => pointAt(pointChange(project, m.receipt!.changedAt!, S.changedHere))}>{S.showChanged}</button></div>
          )}
          {canOfferTurn(m) && yourTurn && !undone && project && (
            <div className="line">
              <div className="line muted">{S.teachOfferHelp}</div>
              <div className="row"><button className="btn" type="button" onClick={() => tryTheNextOne(m.receipt!.checkpoint)}>{S.teachOffer}</button></div>
            </div>
          )}
          {m.undo?.stage === "confirm" && !m.undo.back && project && (
            <ConfirmStep className="line" label={S.undoSure} back={undoId} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.undoSure}</div><div>{keepsMine ? S.undoKeeps : S.undoReplaces}</div>{m.receipt.notesStay?.length ? <div>{S.guard.notesStay(m.receipt.notesStay)}</div> : null}<div className="muted">{undoLimitsLine(m.receipt.notUndoable)}</div>
              <div className="row">
                <button className="btn danger" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, m.undo!.checkpoint)); }}>{S.undoYes}</button>
                <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.undoNo}</button>
              </div></ConfirmStep>
          )}
          {m.undo?.stage === "working" && <div className="line" role="status">{m.undo.back ? (m.receipt?.proof === "passed" ? S.bringBackWorking : S.bringBackChangesWorking) : S.undoWorking}</div>}
          {m.undo?.stage === "failed" && <UndoFailed u={m.undo} dispatch={dispatch} />}
          {m.undo?.stage === "done" && <div className="line" role="status">{m.undo.back ? (m.undo.yours?.length ? S.bringBackExcept(m.undo.yours.length, fileNames(m.undo.yours)) : "") : m.undo.yours?.length ? undoneExcept(m.undo.yours) : S.undone}{m.undo.recovered ? ` ${S.undoRecovered}` : ""}{m.undo.large ? ` ${S.undoLarge}` : ""}{m.undo.putBack === "done" ? ` ${S.undoPutBackDone}` : ""}</div>}
          {m.undo?.stage === "done" && !!m.undo.yours?.length && !m.undo.putBack && project && (
            <div className="row"><button id={`${undoId}-back`} className="btn" type="button" onClick={() => dispatch({ type: "ui.putBackAsked" })}>{S.undoPutBack}</button></div>
          )}
          {m.undo?.stage === "done" && m.undo.putBack === "confirm" && project && (
            <ConfirmStep className="line" label={m.undo.back ? S.bringBackPutSure : S.undoPutBackSure} back={`${undoId}-back`} onCancel={() => dispatch({ type: "ui.putBackCancelled" })}><div>{m.undo.back ? S.bringBackPutSure : S.undoPutBackSure}</div>
              <div className="row">
                <button className="btn danger" type="button" onClick={() => { dispatch({ type: "ui.putBackSent" }); void send(undoPutBack(project, m.undo!.checkpoint)); }}>{S.undoPutBackYes}</button>
                <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.putBackCancelled" })}>{S.undoPutBackNo}</button>
              </div></ConfirmStep>
          )}
          {m.undo?.stage === "done" && m.undo.putBack === "working" && <div className="line" role="status">{S.undoPutBackWorking}</div>}
          {m.undo?.stage === "done" && m.undo.putBack === "failed" && <div className="line" role="alert">{m.undo.putBackNote}</div>}
          {/* M45: Bring the fix back restores the safety copy the Undo made first (shadow snapshots only, never git). An Undo
              from the timeline or of one task shows no extra line: the result row above already says Undone. */}
          {bringBackCan(m, project) && (
            <div className="row"><button id={`${undoId}-bring`} className="btn" type="button" onClick={() => dispatch({ type: "ui.bringBackAsked" })}><Icon name="undo" size={14} />{m.receipt?.proof === "passed" ? S.bringBack : S.bringBackChanges}</button></div>
          )}
          {m.undo?.stage === "confirm" && m.undo.back && project && (
            <ConfirmStep className="line" label={S.bringBackSure} back={`${undoId}-bring`} onCancel={() => dispatch({ type: "ui.undoCancelled" })}><div>{S.bringBackSure}</div>
              <div className="row">
                <button className="btn" type="button" onClick={() => { dispatch({ type: "ui.undoSent" }); void send(undo(project, m.undo!.checkpoint)); }}>{S.bringBackYes}</button>
                <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.undoCancelled" })}>{S.bringBackNo}</button>
              </div></ConfirmStep>
          )}
          {m.explain && m.explain.checkpoint === m.receipt.checkpoint && <ExplainBox e={m.explain} key={m.explain.checkpoint} />}
          {groups.on("followUp") && (canFollowUp(m, project) || m.followUp === "sending") && (!followHidden && (
            <FollowUpBox project={project} sending={m.followUp === "sending"} retry={canRetry({ ...m, followUp: "idle" }, project) && !chips.includes("fix") && !chipFixAsk} onSent={followSent} onRefused={followRefused}
              text={followText} setText={(t) => { setFollowText(t); if (!t) followFromVoice.current = false; }}
              listening={m.voice?.stage === "listening" && overReceipt.current && setting("talk.followUpByPointing") === true}
              answer={!!m.receipt.asks && !undone} />
          ))}
          {/* M66 (the shortlist, item 1): two or three fixed one tap chips, always last (resultChips.ts). Undo and Fix it only
              ask: their own question comes first, then the change runs with its safety copy and its receipt. */}
          {chips.length > 0 && (
            <div className="row result-chips" role="group" aria-label={S.resultChips.label}>
              {chips.map((c) => <Button key={c} id={c === "fix" ? "result-chip-fix" : undefined} size="sm" onClick={() => chipDo(c)}>{S.resultChips[c]}</Button>)}
            </div>
          )}
          {chipFixAsk && project && (
            <ConfirmStep className="line" label={S.resultChips.fixSure} back="result-chip-fix" onCancel={() => setChipFixAsk(false)}><div>{S.resultChips.fixSure}</div>
              <div className="row">
                <button className="btn" type="button" onClick={() => { setChipFixAsk(false); followSent(false); void send(retryTask(project)).catch(followRefused); }}>{S.resultChips.fixYes}</button>
                <button className="btn" type="button" data-cancel onClick={() => setChipFixAsk(false)}>{S.resultChips.fixNo}</button>
              </div></ConfirmStep>
          )}
        </section>
        );
      })()}
      {/* After a result, what was checked is its proof ticks, inside it (M69): never a second card under it. */}

      {show("teach") && m.teach && (
        <section className={`panel ${m.teach.stage === "refused" || m.teach.stage === "left" || (m.teach.stage === "checked" && m.teach.result?.verdict === "failed") ? "amber" : ""}`} role="status" aria-label={S.teachTitle}>
          <h2>{S.teachTitle}</h2>
          {teachLines(m.teach).map((l, i) => <div className="line" key={i}>{l}</div>)}
          {/* No Close while the old code is back at the person's place: Put my fix back, or Leave it as it is (teachActions). */}
          <div className="row">
            {teachActions(m.teach).map((a) => {
              const t = m.teach!;
              switch (a) {
                case "where": return <button key={a} className="btn" type="button" onClick={() => pointAt(pointChange(project, t.target!, S.teachHere))}>{S.pointWhere}</button>;
                case "check": return <button key={a} className="btn primary" type="button" onClick={() => { dispatch({ type: "ui.teachChecking", agent: AGENT }); void send(checkMyChange(project, t.checkpoint)); }}>{S.teachCheck}</button>;
                case "putBack": return <button key={a} className="btn" type="button" onClick={() => { dispatch({ type: "ui.teachRestore" }); void send(undo(project, t.restore!, true)); }}>{S.teachPutBack}</button>;
                case "leave": return <button key={a} className="btn" type="button" onClick={() => { putAside(t.agent); void invoke("showme_clear"); dispatch({ type: "ui.teachLeft" }); }}>{S.teachLeave}</button>;
                case "close": return <button key={a} className="btn" type="button" onClick={() => { putAside(t.agent); void invoke("showme_clear"); dispatch({ type: "ui.teachClosed" }); }}>{S.pointClose}</button>;
              }
            })}
          </div>
        </section>
      )}

      {show("browser") && bv && (
        <section className={`panel ${m.browser.stage === "failed" ? "amber" : ""}`} role="status" aria-label={S.browserTitle}>
          <h2>{S.browserTitle}</h2>
          <div className="line">{bv.line}</div>
          {typeof bv.percent === "number" && <progress max={100} value={bv.percent} aria-label={S.browserProgressLabel} />}
          {(bv.button || bv.closable) && (
            <div className="row">
              {bv.button && <button className="btn primary" type="button" disabled={bv.busy} onClick={getTheBrowser}>{bv.button}</button>}
              {bv.closable && <button className="btn" type="button" onClick={() => dispatch({ type: "ui.browserClosed" })}>{S.closeFinished}</button>}
            </div>
          )}
        </section>
      )}


      {show("voice") && m.voice && (
        <section className={`panel ${["error", "mic_refused", "blocked", "needs_mic", "needs_model"].includes(m.voice.stage) ? "amber" : ""}`} role="status" aria-label={S.voiceTitle}>
          <h2>{S.voiceTitle}</h2>
          <div className="line">{m.voice.message}{m.voice.stage === "downloading" && typeof m.voice.percent === "number" ? ` ${m.voice.percent}%` : ""}</div>
          {/* Round 2: every stage but listening, transcribing and downloading has a way out: Close, Not now beside the
              download, and Open System Settings when the words need Accessibility to land where the person types. */}
          {m.voice.stage === "needs_model" && <div className="row"><button className="btn primary" type="button" onClick={() => void invoke("voice_download")}>{S.voiceDownload}</button><button className="btn" type="button" onClick={() => dispatch({ type: "ui.voiceClosed" })}>{S.voiceNotNow}</button></div>}
          {voiceHasClose(m.voice.stage) && <div className="row">
            {m.voice.stage === "needs_access" && <button className="btn primary" type="button" onClick={() => void invoke("open_permission_page", { which: "accessibility" }).catch(() => {})}>{S.settingsOpenSystem}</button>}
            <button className="btn" type="button" onClick={() => dispatch({ type: "ui.voiceClosed" })}>{S.voiceClose}</button></div>}
        </section>
      )}

      {show("point") && m.point && (
        <section className={`panel ${m.point.stage === "found" ? "amber" : ""}`} role="status" aria-label={m.point.stage === "checking" ? S.pointChecking : S.pointTitle}>
          {/* Found: the hero above already says what broke (the audit, item 53), so the title is for VoiceOver only then. */}
          {/* Round 1: while it only checks, no "What's wrong" title (nothing was found yet); the hero says Checking. */}
          {m.point.stage !== "checking" && <h2 className={m.point.stage === "found" && !m.practice ? "sr" : undefined}>{m.point.stage === "clear" ? S.screens.pass.title : S.pointTitle}</h2>}
          {m.point.stage === "checking" && <div className="line">{S.pointChecking}</div>}
          {/* M58 (UI 20): each line names the button that is really there, Look at my screen, or the ask box when it is off. */}
          {m.point.stage === "clear" && <div className="line">{S.screens.pass.clear(everydayOn ? S.everydayLookInstead : null)}</div>}
          {m.point.stage === "gaps" && <div className="line">{S.screens.pass.gaps(everydayOn ? S.everydayLookInstead : null)}</div>}
          {m.point.stage === "nothing" && <div className="line">{S.screens.pass.nothing(everydayOn ? S.everydayLookInstead : null)}</div>}
          {m.point.note && <div className="line muted" role="note">{m.point.note}</div>}
          {/* The hero says which check found it (the audit, item 53); with a practice open the card says it itself. */}
          {m.point.stage === "found" && m.practice && <div className="line"><b>{m.point.label}</b></div>}
          {/* The presses right after its first line (the audit, item 13), then what broke and where, as the evidence. */}
          {m.point.stage !== "checking" && (
            <div className="row">
              {m.point.stage === "found" && pointsOnScreen(m.point.problem) && <button className="btn" type="button" onClick={() => pointProblem(project, m.point?.problem)}>{S.pointWhere}</button>}
              {fixOffered(blocker) && m.point.stage === "found" && buttonShown("pointWhy") && <button className="btn" type="button" disabled={m.diagram?.stage === "asking"} onClick={() => drawIt("Why did this break?", m.point?.problem && m.point.problem.kind === "line" ? { kind: "line", file: m.point.problem.file, line: m.point.problem.line, message: m.point.problem.message } : { message: m.point?.problem?.message ?? m.point?.message })}>{S.drawWhy}</button>}
              {/* While a fix already runs (a practice's, or one asked for from Learn), Fix it is not offered again (M51 polish). */}
              {m.point.stage === "found" && !working && !m.point.fixing && fixOffered(blocker) && <button className="btn primary" type="button" onClick={fixKnown}>{S.pointFix}</button>}
              {m.point.stage === "found" && m.point.fixing && <span className="fix-starting" role="status"><b>{S.fix.starting}</b> <span className="muted">{S.fix.startingLine}</span></span>}
              {m.point.stage === "found" && !working && canBisect(m) && project && buttonShown("whichTask") && <button className="btn" type="button" onClick={findBreaker}>{S.bisectButton}</button>}
              {/* The project's checks found nothing wrong: the problem may be in another app, so the screen can be looked at (point.everyday). */}
              {["clear", "gaps", "nothing"].includes(m.point.stage) && everydayOn && <button className="btn" type="button" onClick={() => { pressed(); putAside(m.point?.agent); dispatch({ type: "ui.pointClosed" }); lookEveryday(); }}>{S.everydayLookInstead}</button>}
              {/* While the fix starts, Stop (in the hero) is the way out; Close would be unclear (cancel, or only hide?). */}
              {!m.point.fixing && <button className="btn" type="button" onClick={() => { putAside(m.point?.agent); void invoke("showme_clear"); dispatch({ type: "ui.pointClosed" }); }}>{S.pointClose}</button>}
            </div>
          )}
          {m.point.stage === "found" && <>
            <div className="line">{m.point.problem && m.point.problem.kind === "line" && !lineOf(m.point.problem) ? `${m.point.problem.file}, line ${m.point.problem.line}: ` : ""}{m.point.problem?.message || plainPath(m.point.message ?? "", project)}</div>
            {/* M51: where it is and the line itself, as a proof row in the system mono. */}
            <FailingLine problem={m.point.problem} />
            {/* Review of M98: while fixing is not switched on, one plain line in place of Fix it and Why (homeHero.ts fixOffered). */}
            {!fixOffered(blocker) && <div className="line muted" role="note">{S.pointFixOff}</div>}
          </>}
        </section>
      )}

      {show("everyday") && ed && ed.stage !== "looking" && (
        <section className={`panel ${["found", "still", "ask"].includes(ed.stage) ? "amber" : ""}`} role="status" aria-label={S.everydayTitle}>
          <h2>{S.everydayTitle}</h2>
          {ed.stage === "none" && <div className="line">{S.everydayNone}</div>}
          {ed.stage === "still" && <div className="line"><b>{S.everydayStill}</b></div>}
          {ed.stage !== "none" && <div className="line">{ed.problem}</div>}
          {ed.stage === "checking" && <div className="line muted">{S.everydayChecking}</div>}
          {ed.stage === "fixed" && <div className="line"><b>{S.everydayFixed}</b></div>}
          {ed.stage === "ask" && <div className="line"><b>{ed.ask === "looks" ? S.everydayLooksFixed : ed.ask === "stillRead" && ed.code ? S.everydayStillRead(ed.code) : S.everydayAsk}</b></div>}
          {ed.stage === "saidWorks" && <div className="line">{ed.ask === "looks" ? S.everydaySaidWorksLooked : S.everydaySaidWorks}</div>}
          {["found", "still"].includes(ed.stage) && ed.fixes && ed.fixes.length > 0 && (<>
            <div className="line muted">{S.everydayFixesTitle}</div>
            <ul>{ed.fixes.map((f, i) => <li className="line" key={i}>{f}</li>)}</ul>
          </>)}
          {ed.fromTable && ed.stage !== "none" && <div className="line muted" role="note">{S.everydayFromTable}</div>}
          {["fixed", "saidWorks"].includes(ed.stage) && everydayWhy && <ExplainBox e={everydayWhy} title={S.everydayWhyTitle} note={S.everydayWhyNote} open tutor={false} key={`why:${ed.req ?? ""}`} />}
          <div className="row">
            {ed.stage === "ask" && <>
              <button className="btn primary" type="button" onClick={() => dispatch({ type: "ui.everydaySaid", worked: true })}>{S.lessonYes}</button>
              <button className="btn" type="button" onClick={() => { dispatch({ type: "ui.everydaySaid", worked: false }); checkEveryday(false); }}>{S.lessonNo}</button>
            </>}
            {/* With no step shown yet: Show me the steps, a fresh everyday look (never a look again, so it cannot say fixed before anything was done). After that: Check it is fixed looks again, and points at the next step when it is not. */}
            {(() => { const act = mainAction(ed, !!walk, lastWalk.current?.steps.length ?? 0); return act && <button className="btn primary" type="button" onClick={() => { if (act === "steps") { pressed(); lookEveryday(everydayStepsAsk(ed.problem)); } else checkEveryday(); }}>{act === "steps" ? S.everydaySteps : S.everydayCheck}</button>; })()}
            {ed.stage === "none" && project && buttonShown("findProblem") && <button className="btn" type="button" onClick={() => { pressed(); dispatch({ type: "ui.everydayClosed" }); dispatch({ type: "ui.findProblem" }); void sendOrExplain(findProblem(project), () => dispatch({ type: "ui.pointClosed" })); }}>{S.everydayCheckProject}</button>}
            <button className="btn" type="button" onClick={() => { void invoke("showme_clear"); setWalk(null); dispatch({ type: "ui.everydayClosed" }); }}>{S.pointClose}</button>
          </div>
        </section>
      )}

      {show("bisect") && m.bisect && (
        <section className={`panel ${m.bisect.stage === "done" && m.bisect.outcome === "found" ? "amber" : ""}`} role="status" aria-live="polite" aria-label={S.bisectTitle}>
          <h2>{S.bisectTitle}</h2>
          {bisectLines(m).map((l, i) => <div className="line" key={i}>{l}</div>)}
          {m.bisect.stage === "done" && m.bisect.outcome === "found" && (m.bisect.changed?.length ?? 0) > 0 && (
            <details>
              <summary>{S.bisectWhatChanged}</summary>
              {m.bisect.changed!.map((c) => <div className="line" key={c.file}>{(S as any)[c.kind] ?? c.kind}: {c.file}</div>)}
              {m.bisect.diff && <pre className="diff" tabIndex={0} aria-label={S.bisectWhatChanged}>{m.bisect.diff}</pre>}
            </details>
          )}
          {m.bisect.undoStage === "confirm" && m.bisect.task && project && (
            <ConfirmStep className="line" label={S.bisectUndoSure(m.bisect.changedCount ?? m.bisect.changed?.length ?? 0)} back={bisectUndoId} onCancel={() => dispatch({ type: "ui.bisectUndoCancelled" })}><div>{S.bisectUndoSure(m.bisect.changedCount ?? m.bisect.changed?.length ?? 0)}</div>
              <div className="row">
                <button className="btn danger" type="button" onClick={() => { dispatch({ type: "ui.bisectUndoSent" }); void send(undoOneTask(project, m.bisect!.task!.checkpoint)); }}>{S.bisectUndoYes}</button>
                <button className="btn" type="button" data-cancel onClick={() => dispatch({ type: "ui.bisectUndoCancelled" })}>{S.bisectUndoNo}</button>
              </div></ConfirmStep>
          )}
          <div className="row">
            {m.bisect.stage === "running" && <button className="btn" type="button" onClick={() => void stopNow()}>{S.stop}</button>}
            {m.bisect.stage === "done" && m.bisect.outcome === "found" && m.bisect.undo === "safe" && !m.bisect.undoStage && project && <button id={bisectUndoId} className="btn danger" type="button" onClick={() => dispatch({ type: "ui.bisectUndoAsked" })}>{S.bisectUndo}</button>}
            {m.bisect.stage === "done" && m.bisect.undoStage !== "working" && <button className="btn" type="button" onClick={() => { putAside(m.bisect?.agent); dispatch({ type: "ui.bisectClosed" }); }}>{S.bisectClose}</button>}
          </div>
        </section>
      )}

      {show("errorHelp") && m.eh && (
        <section className={`panel ${["refused", "error", "needs_accessibility", "nothing_selected", "consent"].includes(m.eh.stage) ? "amber" : ""}`} role="status" aria-live="polite" aria-label={S.ehTitle}>
          <h2>{S.ehTitle}</h2>
          {["ready", "unexplained"].includes(m.eh.stage) && m.eh.excerpt && <div className="line muted">{m.eh.excerpt}</div>}
          {ehLines(m).map((l, i) => <div className="answer" key={i}>{l}</div>)}
          {m.eh.stage === "consent" && (
            <div className="row">
              <button className="btn primary" type="button" onClick={() => void invoke("eh_consent", { choice: "always" })}>{S.phAlways}</button>
              <button className="btn" type="button" onClick={() => void invoke("eh_consent", { choice: "once" })}>{S.phOnce}</button>
              <button className="btn" type="button" onClick={() => void invoke("eh_consent", { choice: "never" })}>{S.phNever}</button>
            </div>
          )}
          <div className="row">
            {["ready", "unexplained"].includes(m.eh.stage) && pointsOnScreen(m.eh.where) && project && m.eh.project === project && <button className="btn" type="button" onClick={() => pointProblem(project, m.eh!.where)}>{S.pointWhere}</button>}
            {m.eh.stage === "ready" && <CopyButton text={ehCopy(m)} label={S.copyAnswer} />}
            {["ready", "unexplained"].includes(m.eh.stage) && m.eh.evidence && project && m.eh.project === project && <button className="btn primary" type="button" disabled={working} onClick={() => { pressed(); dispatch({ type: "ui.undoClosed" }); void send(fixError(project, m.eh!.evidence!, m.eh!.where)); void invoke("eh_dismiss"); }}>{S.ehFix}</button>}
            <button className="btn" type="button" onClick={() => { void invoke("eh_dismiss"); dispatch({ type: "ui.ehClosed" }); }}>{["reading", "thinking", "consent"].includes(m.eh.stage) ? S.planCancel : S.ehClose}</button>
          </div>
        </section>
      )}

      {show("secondLook") && m.sl && (
        <section className={`panel ${["refused", "error", "needs_accessibility", "nothing_selected", "consent", "failed", "off"].includes(m.sl.stage) || m.sl.verdict === "check" ? "amber" : ""}`} role="status" aria-live="polite" aria-label={S.slTitle}>
          <h2>{S.slTitle}</h2>
          {slLines(m).map((l, i) => <div className="answer" key={i}>{l}</div>)}
          {m.sl.stage === "consent" && (
            <div className="row">
              <button className="btn primary" type="button" onClick={() => void invoke("sl_consent", { choice: "always" })}>{S.phAlways}</button>
              <button className="btn" type="button" onClick={() => void invoke("sl_consent", { choice: "once" })}>{S.phOnce}</button>
              <button className="btn" type="button" onClick={() => void invoke("sl_consent", { choice: "never" })}>{S.phNever}</button>
            </div>
          )}
          {slSources(m).map((src) => <ResearchNote key={src.url} text={S.slSource(src.title)} source={src.url} />)}
          <div className="row">
            {m.sl.stage === "ready" && <CopyButton text={slCopy(m)} label={S.copyAnswer} />}
            <button className="btn" type="button" onClick={() => { void invoke("sl_dismiss"); dispatch({ type: "ui.slClosed" }); }}>{["reading", "thinking", "consent"].includes(m.sl.stage) ? S.planCancel : S.ehClose}</button>
          </div>
        </section>
      )}

      {show("showMe") && m.showme && (
        <section className={`panel ${m.showme.stage === "error" || m.showme.stage === "needs_permission" || m.showme.stage === "window_changed" ? "amber" : ""}`} role="status" aria-label={S.showMe}>
          <h2>{S.showMe}</h2>
          <div className="line">{m.showme.message}</div>
          {["pointing", "pointing_roughly", "your_turn_miss"].includes(m.showme.stage) && (walk || m.showme.turn) && (
            <div className="row">
              <button className="btn" type="button" onClick={() => { pressed(); void invoke("do_it_for_me"); }}>{S.doItForMe}</button>
              {walk && <button className="btn" type="button" onClick={() => nextStep()}>{S.showMeNext}</button>}
              <button className="btn" type="button" onClick={() => { void invoke("showme_clear"); setWalk(null); }}>{S.showMeDone}</button>
            </div>
          )}
          {["your_turn_done", "done_for_you"].includes(m.showme.stage) && walk && asking && (
            <div className="row">
              <div className="line">{S.lessonWorked}</div>
              <button className="btn primary" type="button" onClick={() => nextStep(true)}>{S.lessonYes}</button>
              <button className="btn" type="button" onClick={() => nextStep(false)}>{S.lessonNo}</button>
              <button className="btn" type="button" onClick={() => { void invoke("showme_clear"); setWalk(null); setAsking(false); }}>{S.showMeDone}</button>
            </div>
          )}
          {["your_turn_done", "done_for_you"].includes(m.showme.stage) && !walk && <div className="row"><button className="btn" type="button" onClick={() => { void invoke("showme_clear"); }}>{S.onlineClose}</button></div>}
          {(["error", "needs_permission", "opened", "window_changed", "not_sure", "labelled"].includes(m.showme.stage) || (["pointing", "pointing_roughly"].includes(m.showme.stage) && !walk && !m.showme.turn)) && <div className="row"><button className="btn" type="button" onClick={() => { void invoke("showme_clear"); setWalk(null); }}>{S.onlineClose}</button></div>}
        </section>
      )}

      {show("recap") && m.recap && recapWorthACard(m.recap) && (
        // M69 (the YC benchmark spec 3.5): the first line as the headline, the rest as a short timeline of up to three rows, the
        // next step as the one main button. Only the runner's own lines, never words made up here (rule 14).
        <section className="panel where-card" role="status" aria-label={S.recapTitle}>
          <span className="where-label">{S.recapTitle}</span>
          {(() => { const ls = recapShownLines(m.recap.lines); return (<>
            {ls[0] && <h2 className="where-head">{ls[0]}</h2>}
            {ls.length > 1 && <ol className="where-rows">{ls.slice(1, 4).map((l, i) => <li key={i}><span className="where-dot" aria-hidden="true" />{l}</li>)}</ol>}
            {ls.length > 4 && <details className="where-more"><summary>{S.screens.whereMore(ls.length - 4)}</summary>{ls.slice(4).map((l, i) => <div className="answer" key={i}>{l}</div>)}</details>}
          </>); })()}
          <div className="row">{m.recap.next && m.recap.next.action !== "none" && <Button kind="primary" onClick={whereNext}>{S.recapNext[m.recap.next.action]}</Button>}<CopyButton text={recapCopy(m.recap)} label={S.copyAnswer} /><Button kind="quiet" onClick={() => dispatch({ type: "ui.recapClosed" })}>{S.recapClose}</Button></div>
          <p className="page-caption where-source">{S.recapSource}</p>
        </section>
      )}

      {/* M73 (fluid, item 12): after Keep, "Kept" with Undo for ten seconds, inside Home. Undo still asks first (rule 13): it
          opens History with that fix's Undo question under its row. */}
      {kept && <Toast key={kept.n} text={S.homeNow.kept} action={S.homeNow.undo} onAction={() => { const cp = kept.checkpoint; setKept(null); dispatch({ type: "ui.undoAsked", checkpoint: cp }); pickTab("did"); }} onDone={() => setKept(null)} />}
      {show("toast") && m.toast && (
        <section className="panel" role="status" aria-label={S.memoryTitle}>
          <div className="line">{savedWords(m)}</div>
          <div className="row">
            <button className="btn" type="button" onClick={() => { for (const l of m.toast!.lines) void send(forgetLine(project, l.scope, l.id)); dispatch({ type: "ui.toastClear" }); }}>{S.memoryUndo}</button>
            <button className="btn" type="button" onClick={() => { dispatch({ type: "ui.toastClear" }); pickTab("memory"); }}>{S.memorySeeAll}</button>
            {toastMs() === null && <button className="btn" type="button" onClick={() => dispatch({ type: "ui.toastClear" })}>{S.memoryClose}</button>}
          </div>
        </section>
      )}


      {show("memory") && !project && <div className="line muted">{S.homeMemoryNoProject}</div>}
      {show("memory") && project && !m.memory && !m.memoryNote && m.runnerUp && <MemoryLoading onRetry={() => { dispatch({ type: "ui.memoryRetry" }); void send(listMemory(project)); }} />}
      {show("memory") && project && !m.memory && m.memoryNote && (
        <div className="line" role="alert">{m.memoryNote} <button className="btn" type="button" onClick={() => { dispatch({ type: "ui.memoryRetry" }); void send(listMemory(project)); }}>{S.tryAgain}</button></div>
      )}
      {show("memory") && m.memory && (
        <section className="panel memory" aria-label={S.memoryTitle}>
          <h2 className="sr">{S.memoryTitle}</h2>
          {/* M71: the lead, then a row per note with its source. */}
          <Lead className="mem-lead" title={<p className="ui-lead-title" role="heading" aria-level={2}>{S.screens.memoryLead}</p>} line={<p className="ui-lead-line">{S.memoryNever}</p>} />
          {m.memory.paused && <div className="line"><b>{S.memoryPaused}</b></div>}
          {m.memory.problems.map((p, i) => <div className="line blocked" key={i}>{p}</div>)}
          {m.memoryNote && <div className="line blocked" role="alert">{m.memoryNote}</div>}
          {/* M78: exactly what Claude Code is handed as a session starts, each line with its source and Forget. */}
          <StartBlockPart start={m.memory.start ?? null} project={project} send={send} onSettings={(place) => { setSetPlace(place); pickTab("settings"); }} />
          <MemoryList title={S.screens.aboutProject(projectName)} eraseLabel={S.screens.eraseProject(projectName)} scope="project" lines={m.memory.projectLines} project={project} />
          <MemoryList title={S.screens.aboutYou} eraseLabel={S.screens.eraseYou} scope="profile" lines={m.memory.profileLines} project={project} />
          <SharedFilesRow project={project} refresh={m.notice} send={send} />
          {/* What the page can change, as rows in one group like Settings (the audit, item 50: a cloud of six pills, and a
              Close that sat on a place). Each section keeps its own one Erase all. */}
          <Group title={S.memorySettingsTitle}>
            <Row label={S.memoryLearning} description={S.memoryLearningHelp} control={<Switch checked={!m.memory.paused} label={S.memoryLearning} onChange={(on) => void changeSetting("memory.paused", !on)} />} />
            {/* M78: export every note to one plain file, and restore from it (memoryStart.tsx). */}
            <NotesBackupRows project={project} projectName={projectName} send={send} exportCommand={() => exportMemory(project)} restoreCommand={(t) => restoreMemory(project, t)} />
            <Row label={S.agentsRemove} description={S.agentsRemoveHelp} control={<Button size="sm" label={S.agentsRemove} onClick={() => void send(answerAgents(project, "remove"))}>{S.memoryRemove}</Button>} />
          </Group>
        </section>
      )}
      {show("history") && <HistoryPanel items={project ? m.history : []} reviews={project ? m.reviewHistory ?? [] : []} saved={project ? m.savedRows ?? [] : []} asked={project ? m.askedRows ?? [] : []} caught={project ? m.caught ?? null : null} q={historyQ} setQ={setHistoryQ} undoState={m.undo} project={project} keepsMine={keepsMine} dispatch={dispatch} focus={historyFocus} askedFocus={askedFocus}
        reviewUndo={m.reviewUndo ?? null} undoFor={(batch, idBase) => undoFlow(batch, "history", idBase, true)} askUndo={(batch) => { if (!project) return; dispatch({ type: "ui.reviewUndoAsked", project, batch, where: "history" }); void sendQuiet(lookCommand(project, batch)).catch(() => dispatch({ type: "ui.reviewUndoRefused" })); }} now={clock} onAsk={() => { pickTab("now"); setTimeout(() => box.current?.focus(), 0); }} onPractice={groups.groupOn("guide") ? () => beginPractice(FIRST_PRACTICE) : undefined}
        shotFor={(cp) => (m.receipt?.checkpoint === cp && !m.receipt.undone ? m.receipt.visual?.image : undefined)} />}
      {/* F28: watch routines start off, so the fold stays away until they are on or this folder already has watches. */}
      {show("watch") && project && groups.on("watch") && (routinesOn || watchesOf(m.watches, project).length > 0) && (
        <details className="more" open={watchesOf(m.watches, project).some((w) => w.state === "failing")}>
          <summary>{S.watch.title}</summary>
          <WatchPanel watches={watchesOf(m.watches, project)} asked={m.watchAsked} fixOn={groups.on("connections") && groups.on("drive")} h={watchHandlers} />
        </details>
      )}
      {/* The folder's notes on Now (its name and its menu are in the top bar), and the link field once Open from a link is
          chosen there. */}
      {home.tab === "now" && show("ask") && mode !== "rest" && mode !== "working" && !side && <RecentList items={project ? m.history : []} now={clock} onOpen={openRecent} />}
      {show("folder") && <div className="foot">
      {awayFolder(m) && <div className="line muted" role="status">{S.awayWorking(awayFolder(m)!)}</div>}
      {copying && <div className="line muted" role="status">{S.copying}</div>}
      {linkOpen && (
        <div className="row">
          <input ref={focusOnShow} aria-label={S.openLinkLabel} placeholder="https://github.com/name/project" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) openLink(); if (e.key === "Escape") { e.stopPropagation(); setLinkOpen(false); focusBack(linkId); } }} />
          <Button kind="secondary" onClick={openLink}>{S.openLinkGo}</Button>
          <Button kind="quiet" onClick={() => { setLinkOpen(false); focusBack(linkId); }}>{S.planCancel}</Button>
        </div>
      )}
      {m.cloneNote && <div className="error" role="alert">{m.cloneNote} <button className="btn" type="button" onClick={() => dispatch({ type: "ui.cloneNoteClosed" })}>{S.onlineClose}</button></div>}
      {folderNote && <div className="error" role="alert">{folderNote}</div>}
      </div>}
      </div>
      </PartBoundary>)}
      </div>
      </div>
    </main>
    </HomeStage>
  );
}
// Settings (settingsStore.ts): asked for once, kept in step with every change. The saved text size is on the page before
// Home first draws, so nothing jumps (until the shell answers, the choice kept in this page's own storage before the
// registry is used, with the same meaning).
startSettings();
applyTextSize(textSize());
// Less motion (character.motion) stops Home's own animations too.
followLessMotion();
// The page mounts itself in its window; the DOM tests (app/dom) import Card and render it themselves, with no #root.
const rootEl = typeof document === "undefined" ? null : document.getElementById("root");
if (rootEl) createRoot(rootEl).render(<StrictMode><Card /></StrictMode>);

/** Anthropic's Claude on this Mac (M22): its state from the shell, kept in step with the download. Read once by Home, so
 *  the hero can say Claude is missing (the audit, item 12) and the notice under the ask box can show the progress. */
type ClaudeSt = { state: string; received?: number; total?: number | null; message?: string };
function useClaudeStatus(): [ClaudeSt | null, (s: ClaudeSt) => void] {
  const [st, setSt] = useState<ClaudeSt | null>(null);
  useEffect(() => {
    void invoke("claude_status").then((v) => setSt(v as ClaudeSt)).catch(() => {});
    const off = listen("claude-install", (e) => setSt(e.payload as ClaudeSt));
    return () => { off.then((f) => f()); };
  }, []);
  return [st, setSt];
}
const getClaude = (setSt: (s: ClaudeSt) => void) => { setSt({ state: "installing", received: 0 }); void invoke("claude_install_now").catch(() => {}); };

/** Anthropic's Claude missing or damaged after the first run (M22): one plain line and Get Claude (a secondary button: the
 *  hero's main button is the one main way out), with the download's progress. Shows nothing while Claude is ready. */
function ClaudeNotice({ st, setSt }: { st: ClaudeSt | null; setSt: (s: ClaudeSt) => void }) {
  if (!st || st.state === "ready") return null;
  const mb = Math.round((st.received ?? 0) / 1e6), pct = st.total ? Math.min(100, Math.round(((st.received ?? 0) / st.total) * 100)) : null;
  return (
    <section className="panel notice claude-notice" role="status">
      <div className="line">{st.state === "installing" ? S.fr.claudeGetting(mb, pct) : st.state === "failed" ? st.message : S.fr.claudeMissing}</div>
      {st.state !== "installing" && <div className="row"><button className="btn" type="button" onClick={() => getClaude(setSt)}>{st.state === "failed" ? S.fr.claudeAgain : S.fr.claudeInstall}</button></div>}
    </section>
  );
}
