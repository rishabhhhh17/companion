// The plan on the pages (M138: the plan lives on the Squibby account). The Plan card on Account, the plans sheet (Pro and
// Max), the limit card on Home and the small Pro tag. What each shows is decided in plan.ts; this file only draws it and
// sends the person's presses to the shell (tauri.ts proCommands). There is no card form, no login form and no web view:
// checkout and Manage plan open Dodo's own pages in the person's browser, and the plan turns on by itself when the payment
// lands (the shell asks the server every few seconds while a checkout is open). Every word is in strings.ts.
import { useState } from "react";
import { Button, Card, Sheet } from "./ui/parts.tsx";
import { limitCard, offerLines, planCard, planIncludes, planProblem, plansSheet, type Item, type LimitView, type PlanButton, type PlanStatus, type Usage } from "./plan.ts";
import { notePlan } from "./usePlan.ts";
import { proCommands } from "./tauri.ts";
import { S } from "./strings.ts";

/** What a press needs: a line to say what happened (Settings' foot line, or Home's notice). */
type Say = (line: string) => void;

/** The presses every plan card shares: See plans, Move to Max, Manage plan, Check again. */
function usePresses(say: Say) {
  const [sheet, setSheet] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const run = (p: Promise<unknown>, done?: (v: unknown) => void) => {
    setProblem(""); setBusy(true);
    void p.then((v) => { if (v !== undefined) notePlan(v); done?.(v); }).catch((e) => setProblem(planProblem(e))).finally(() => setBusy(false));
  };
  const press = (id: PlanButton["id"], extra?: { notNow?: () => void }) => {
    switch (id) {
      case "getPro": case "getMax": setProblem(""); setSheet(true); break;
      case "billing": setProblem(""); void proCommands.openPortal().catch((e) => setProblem(planProblem(e))); break;
      case "checkAgain": run(proCommands.status(), () => say(S.plan.checked)); break;
      case "notNow": extra?.notNow?.(); break;
    }
  };
  return { sheet, setSheet, problem, setProblem, busy, run, press };
}

const Problem = ({ text }: { text: string }) => (text ? <p className="set-problem" role="alert">{text}</p> : null);

/** The Plan card on Account: one line, at most two facts, its buttons. With payments off: Early access. */
export function PlanCardView({ status, usage, say, anchor }: { status: PlanStatus; usage: Usage | null; say: Say; anchor?: string }) {
  const card = planCard(status, usage);
  const p = usePresses(say);
  return (
    <div className="plan" id={anchor}>
      <p className="plan-line" data-mark={card.mark === "none" ? undefined : card.mark}>{card.line}</p>
      {card.facts.map((f) => <p className="plan-fact" key={f}>{f}</p>)}
      {card.buttons.length > 0 && <div className="set-buttons">{card.buttons.map((b) => (
        <Button key={b.id} kind={b.kind} disabled={p.busy} onClick={() => p.press(b.id)}>{b.label}</Button>
      ))}</div>}
      <Problem text={p.problem} />
      {p.sheet && <PlansSheet status={status} onClose={() => p.setSheet(false)} />}
    </div>
  );
}

/** The plans sheet: Pro and Max (on Pro, only Max), each Yearly then Monthly, each opening Dodo's checkout in the browser.
 *  Then a calm line while the payment goes through: the plan turns on by itself, nothing to paste. */
export function PlansSheet({ status, onClose }: { status: PlanStatus; onClose: () => void }) {
  const sheet = plansSheet(status);
  const [waiting, setWaiting] = useState<"" | "opened" | "changed">("");
  const [problem, setProblem] = useState("");
  const open = (item: Item) => {
    setProblem("");
    void proCommands.openCheckout(item).then((v) => setWaiting(v === "changed" ? "changed" : "opened")).catch((e) => setProblem(planProblem(e)));
  };
  return (
    <Sheet title={S.plan.getProTitle} dirty={false} instant saveLabel={S.ui.done} onSave={onClose} onClose={onClose}>
      {sheet.plans.map((o) => (
        <div className="plan-includes" key={o.tier} role="group" aria-label={o.title}>
          <p className="plan-line">{o.title}</p>
          <ul>{o.lines.map((l) => <li className="plan-fact" key={l}>{l}</li>)}</ul>
          <div className="pro-choices">
            {o.choices.map((c) => <Button key={c.item} size="lg" disabled={!c.ready} onClick={() => open(c.item)}>{c.was ? <span className="pro-price"><span className="pro-early">{S.plan.earlyBird}</span>{c.label}<s className="pro-was" aria-label={S.plan.wasPrice(c.was)}>{c.was}</s></span> : c.label}</Button>)}
          </div>
        </div>
      ))}
      {sheet.lines.map((l) => <p className="plan-fact" key={l}>{l}</p>)}
      {offerLines(status).map((l) => <p className="plan-fact" key={l}>{l}</p>)}
      {planIncludes(status).length > 0 && <p className="plan-fact">{S.m79.alwaysWork}</p>}
      {waiting && <div className="pro-wait" role="status"><p className="plan-line">{waiting === "changed" ? S.plan.movingTitle : S.plan.waitingTitle}</p><p className="plan-fact">{waiting === "changed" ? S.plan.movingLine : S.plan.waitingLine}</p></div>}
      <Problem text={problem} />
    </Sheet>
  );
}

/** The limit card on Home, in place of the result, and the card behind a Pro tag. Calm: Flowflow keeps its own state,
 *  nothing is red, and Not now always closes it. */
export function LimitPanel({ view, status, usage, say, onClose }: { view: LimitView; status: PlanStatus; usage: Usage | null; say: Say; onClose: () => void }) {
  const card = limitCard(view, status, usage);
  const p = usePresses((line) => { say(line); onClose(); });
  return (
    <Card className="panel pro-limit">
      <p className="plan-line">{card.lines[0]}</p>
      {card.lines.slice(1).map((l) => <p className="plan-fact" key={l}>{l}</p>)}
      <div className="set-buttons">{card.buttons.map((b) => <Button key={b.id} kind={b.kind} disabled={p.busy} onClick={() => p.press(b.id, { notNow: onClose })}>{b.label}</Button>)}</div>
      <Problem text={p.problem} />
      {p.sheet && <PlansSheet status={status} onClose={() => p.setSheet(false)} />}
    </Card>
  );
}

/** The small Pro tag on a Pro feature (section 3). Drawn only where plan.ts proTag says, so never with payments off. */
export const ProTag = ({ corner }: { corner?: boolean }) => <span className={corner ? "pro-tag corner" : "pro-tag"}><span aria-hidden="true">{S.plan.proTag}</span><span className="sr">, {S.plan.proTagSay}</span></span>;
