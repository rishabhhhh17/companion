// The plan on the pages (M138, T31: the plan lives on the person's Squibby account, never a key on this Mac). Plain data
// only, so plan.test.ts can check every state: what the Plan card says and offers, the limit card on Home, the card behind
// a Pro tag, where a Pro tag shows, the plans sheet (Pro and Max), and the go live report. Everything comes from the shell's
// plan_status (account.rs status_json, from the server's GET /v1/me) and the engine's plan.usage (runner/src/plan.ts). With
// payments off every function here says what the app said before: Early access, no tag, no gate. The pages never talk to
// Dodo: checkout and Manage plan open Dodo's own pages in the person's browser. Every word is in strings.ts; no dollar
// amount is written outside prices.json.
import { S } from "./strings.ts";
import { WATERS } from "./lookfeel.ts";
import PRICES_FILE from "./prices.json";

export type Tier = "free" | "pro" | "max";
export type Item = "pro_monthly" | "pro_yearly" | "max_monthly" | "max_yearly" | "report";
export const ITEMS: readonly Item[] = ["pro_monthly", "pro_yearly", "max_monthly", "max_yearly", "report"];

/** The prices, from prices.json only (never written in logic or in strings.ts). Anything that is not a positive amount
 *  reads as not set, and a price not set is never offered. */
export type Prices = { symbol: string; proMonthly: number | null; proYearly: number | null; maxMonthly: number | null; maxYearly: number | null; reportOnce: number | null;
  /** M139: Pro's regular price once the launch price ends, and how many people get the launch price. Not set: no launch. */
  proMonthlyAfterLaunch: number | null; proYearlyAfterLaunch: number | null; launchSeats: number | null };
const amount = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
export function pricesFrom(v: unknown): Prices {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { symbol: typeof o.symbol === "string" && o.symbol.length <= 3 ? o.symbol : "$", proMonthly: amount(o.proMonthly), proYearly: amount(o.proYearly), maxMonthly: amount(o.maxMonthly), maxYearly: amount(o.maxYearly), reportOnce: amount(o.reportOnce),
    proMonthlyAfterLaunch: amount(o.proMonthlyAfterLaunch), proYearlyAfterLaunch: amount(o.proYearlyAfterLaunch), launchSeats: Number.isInteger(o.launchSeats) && (o.launchSeats as number) > 0 ? (o.launchSeats as number) : null };
}
export const PRICES: Prices = pricesFrom(PRICES_FILE);
const money = (n: number, p: Prices = PRICES) => S.m79.money(p.symbol, n);

// ---------- offers (F31): students and invite and earn, from prices.json ----------

/** The founder's offers, from prices.json only. A percent is a whole number from 1 to 99 and the months a whole number from
 *  1 to 24; anything else reads as not set, and an offer not set is never said. */
export type Offers = { studentFirstMonthOff: number | null; friendFirstMonthOff: number | null; inviterShare: number | null; inviterMonths: number | null };
const percent = (v: unknown): number | null => (Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 99 ? (v as number) : null);
export function offersFrom(v: unknown): Offers {
  const o = ((v && typeof v === "object" ? (v as Record<string, unknown>).offers : null) ?? {}) as Record<string, unknown>;
  const months = Number.isInteger(o.inviterMonths) && (o.inviterMonths as number) >= 1 && (o.inviterMonths as number) <= 24 ? (o.inviterMonths as number) : null;
  return { studentFirstMonthOff: percent(o.studentFirstMonthOffPercent), friendFirstMonthOff: percent(o.inviteFriendFirstMonthOffPercent), inviterShare: percent(o.inviterSharePercent), inviterMonths: months };
}
export const OFFERS: Offers = offersFrom(PRICES_FILE);
/** Money to the cent, never a float's tail. */
export const cents = (n: number): number => Math.round(n * 100) / 100;
/** A price less a percent. */
export const less = (price: number, off: number): number => cents(price * (100 - off) / 100);
/** What a year saves against twelve monthly payments, as a whole percent (rounded down, never overstated), or null. */
export const yearlySaves = (monthly: number | null, yearly: number | null): number | null =>
  monthly && yearly && yearly < monthly * 12 ? Math.floor(((monthly * 12 - yearly) * 100) / (monthly * 12)) : null;   // whole numbers first: no float tail
/** Whether prices.json agrees with itself: each yearly price is less than twelve of its monthly ones, and Max costs more
 *  than Pro (a test holds this). */
export const pricesAgree = (p: Prices = PRICES): boolean =>
  yearlySaves(p.proMonthly, p.proYearly) !== null && yearlySaves(p.maxMonthly, p.maxYearly) !== null && !!p.maxMonthly && !!p.proMonthly && p.maxMonthly > p.proMonthly;
/** M139: Pro's prices right now. While the server says the launch price is on: the launch price (proMonthly, proYearly),
 *  with `launch` set. Once it is over: the regular price. A launch is only spoken of when both regular prices are set and
 *  each is higher than its launch price. */
export function proPrices(s: Pick<PlanStatus, "launchPrice">, p: Prices = PRICES): { monthly: number | null; yearly: number | null; launch: boolean } {
  const hasLaunch = !!(p.proMonthly && p.proYearly && p.proMonthlyAfterLaunch && p.proYearlyAfterLaunch && p.launchSeats && p.proMonthlyAfterLaunch > p.proMonthly && p.proYearlyAfterLaunch > p.proYearly);
  if (!hasLaunch) return { monthly: p.proMonthly, yearly: p.proYearly, launch: false };
  return s.launchPrice ? { monthly: p.proMonthly, yearly: p.proYearly, launch: true } : { monthly: p.proMonthlyAfterLaunch, yearly: p.proYearlyAfterLaunch, launch: false };
}
/** M139: the launch price line, only while it is on. */
export function launchLine(s: Pick<PlanStatus, "launchPrice">, p: Prices = PRICES): string | null {
  const now = proPrices(s, p);
  return now.launch ? S.plan.launchLine(money(p.proMonthly!, p), money(p.proYearly!, p), money(p.proMonthlyAfterLaunch!, p), money(p.proYearlyAfterLaunch!, p), p.launchSeats!) : null;
}
/** A student's first month of Pro (monthly), or null when either is not set. */
export const studentFirstMonth = (p: Prices = PRICES, o: Offers = OFFERS): number | null => (p.proMonthly && o.studentFirstMonthOff ? less(p.proMonthly, o.studentFirstMonthOff) : null);
/** An invited friend's first monthly month, or null when either is not set. The offer is for Pro monthly only. */
export const friendFirstMonth = (p: Prices = PRICES, o: Offers = OFFERS): number | null => (p.proMonthly && o.friendFirstMonthOff ? less(p.proMonthly, o.friendFirstMonthOff) : null);
/** The inviter's credit from one friend: the share of the friend's Pro for each month the friend is on it, up to the
 *  months. A yearly plan counts as its yearly price once. Null when an offer is not set. */
export function inviterCredit(friend: { term: "monthly" | "yearly"; paid: number }, p: Prices = PRICES, o: Offers = OFFERS): number | null {
  if (o.inviterShare === null || o.inviterMonths === null || !Number.isInteger(friend.paid) || friend.paid < 0) return null;
  if (friend.term === "monthly") return p.proMonthly ? cents(Math.min(friend.paid, o.inviterMonths) * p.proMonthly * o.inviterShare / 100) : null;
  return p.proYearly ? cents(Math.min(friend.paid, Math.ceil(o.inviterMonths / 12)) * p.proYearly * o.inviterShare / 100) : null;
}
/** The offers' lines on the plans sheet, only while payments are on. Percents only: no amount. */
export function offerLines(s: PlanStatus, p: Prices = PRICES, o: Offers = OFFERS): string[] {
  if (!s.paymentsOn) return [];
  const w = S.m88.offers, saves = yearlySaves(p.proMonthly, p.proYearly);
  return [
    ...(saves !== null ? [w.yearlySaves(saves)] : []),
    ...(p.proMonthly && o.studentFirstMonthOff !== null ? [w.student(o.studentFirstMonthOff)] : []),
    ...(p.proMonthly && o.friendFirstMonthOff !== null && o.inviterShare !== null && o.inviterMonths !== null ? [w.invite(o.friendFirstMonthOff, o.inviterShare, o.inviterMonths)] : []),
  ];
}

/** The free fixes a month. The engine's plan.usage says the real number; this is only what the card says before it comes. */
export const FREE_FIXES = 3;

/** The account's status, as the server says it (account-routes.ts planNow). */
export type AcctState = "free" | "active" | "past_due" | "cancelling" | "on_hold";
const ACCT_STATES: readonly AcctState[] = ["free", "active", "past_due", "cancelling", "on_hold"];
/** The shell's status (plan_status, and the plan-status event), read with care: anything odd reads as payments off. */
export type PlanStatus = {
  paymentsOn: boolean;
  signedIn: boolean;
  /** The server could not be reached just now; the plan is the last one it said (kept for a day by the shell). */
  offline: boolean;
  plan: Tier;
  state: AcctState;
  /** Past due or cancelling: the paid plan's last day (ISO). */
  until: string | null;
  renewsOn: string | null;
  /** The share of this month's included AI used, 0 to 1, or null when not said. */
  monthUse: number | null;
  checkout: Record<Item, boolean>;
  portal: boolean;
  /** M139: the server says Pro's launch price is still on. */
  launchPrice: boolean;
};
/** The engine's free fix count (plan.usage). everUsed: a free fix was proven on this Mac before. */
export type Usage = { used: number; limit: number; resetsOn: string; everUsed: boolean };

const NONE: Record<Item, boolean> = { pro_monthly: false, pro_yearly: false, max_monthly: false, max_yearly: false, report: false };
export const OFF: PlanStatus = { paymentsOn: false, signedIn: false, offline: false, plan: "free", state: "free", until: null, renewsOn: null, monthUse: null, checkout: NONE, portal: false, launchPrice: false };

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const isoOr = (v: unknown): string | null => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) ? v : null);

/** The status the shell sent, or payments off. Payments count as on only when the shell says so in so many words. */
export function statusFrom(v: unknown): PlanStatus {
  if (!v || typeof v !== "object") return OFF;
  const o = v as Record<string, unknown>;
  const signedIn = o.signedIn === true;
  if (o.paymentsOn !== true) return { ...OFF, signedIn };
  const plan: Tier = o.plan === "pro" || o.plan === "max" ? o.plan : "free";
  const state: AcctState = ACCT_STATES.includes(o.state as AcctState) ? (o.state as AcctState) : plan === "free" ? "free" : "active";
  const c = o.checkout && typeof o.checkout === "object" ? (o.checkout as Record<string, unknown>) : {};
  const u = o.use && typeof o.use === "object" ? (o.use as Record<string, unknown>) : null;
  const month = u && typeof u.month === "number" && Number.isFinite(u.month) ? Math.min(1, Math.max(0, u.month)) : null;
  return {
    paymentsOn: true, signedIn, offline: o.offline === true, plan, state,
    until: isoOr(o.until), renewsOn: isoOr(o.renewsOn), monthUse: month,
    checkout: { pro_monthly: c.proMonthly === true, pro_yearly: c.proYearly === true, max_monthly: c.maxMonthly === true, max_yearly: c.maxYearly === true, report: c.report === true },
    portal: o.portal === true, launchPrice: o.launchPrice === true,
  };
}
/** The engine's plan.usage, or null for anything else. */
export function usageFrom(e: unknown): Usage | null {
  if (!e || typeof e !== "object") return null;
  const o = e as Record<string, unknown>;
  if (typeof o.used !== "number" || typeof o.limit !== "number" || typeof o.resetsOn !== "string") return null;
  return { used: num(o.used), limit: num(o.limit), resetsOn: o.resetsOn, everUsed: o.everUsed === true || num(o.used) > 0 };
}

/** "2026-11-01" (or an ISO time) as "1 Nov". A date that cannot be read is said as the 1st of next month on this Mac. */
export function dayWords(day: string, now: Date = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  const month = m ? Number(m[2]) - 1 : (now.getMonth() + 1) % 12;
  const d = m ? Number(m[3]) : 1;
  return `${d} ${S.plan.months[Math.min(11, Math.max(0, month))]}`;
}

const limitOf = (u: Usage | null): number => (u && u.limit > 0 ? u.limit : FREE_FIXES);
const nextMonth = (u: Usage | null): string => dayWords(u?.resetsOn ?? "");

const two = (n: number) => String(n).padStart(2, "0");
/** This Mac's local day, YYYY-MM-DD, as the engine writes resetsOn (runner/src/plan.ts resetsOnOf). */
const localDay = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** The 1st of the month after `d`, local time, YYYY-MM-DD. */
const firstAfter = (d: Date): string => { const n = new Date(d.getFullYear(), d.getMonth() + 1, 1); return `${n.getFullYear()}-${two(n.getMonth() + 1)}-01`; };
/** The count as it stands today: on the 1st (local time) a count from last month reads as a new month's. */
export function usageNow(u: Usage | null, now: Date = new Date()): Usage | null {
  if (!u || !/^\d{4}-\d{2}-\d{2}$/.test(u.resetsOn) || localDay(now) < u.resetsOn) return u;
  return { ...u, used: 0, resetsOn: firstAfter(now) };
}

// ---------- the Plan card ----------

export type Row = "off" | "signedOut" | "offline" | "freeNew" | "free" | "freeLast" | "freeLimit" | "paid" | "pastDue" | "cancelling" | "onHold";

/** Which row the Plan card is in. */
export function planRow(s: PlanStatus, given: Usage | null, now: Date = new Date()): Row {
  // M141: signed out comes first. The payments switch is read from the account, so a signed out Mac never knows it, and
  // "Early access" hid that the person only had to sign in (the founder, 3 Dec 2026).
  if (!s.signedIn) return "signedOut";
  if (!s.paymentsOn) return "off";
  if (s.offline) return "offline";
  if (s.state === "on_hold") return "onHold";
  if (s.plan !== "free") return s.state === "past_due" ? "pastDue" : s.state === "cancelling" ? "cancelling" : "paid";
  const u = usageNow(given, now);
  if (!u) return "freeNew";
  if (u.used >= limitOf(u)) return "freeLimit";
  if (!u.everUsed && u.used === 0) return "freeNew";
  return limitOf(u) - u.used === 1 ? "freeLast" : "free";
}

export type PlanButtonId = "getPro" | "getMax" | "billing" | "checkAgain" | "notNow";
export type PlanButton = { id: PlanButtonId; label: string; kind: "primary" | "secondary" | "quiet" };
/** A card's words and buttons. mark: a dot before the line (amber when the plan needs a look). At most one primary button. */
export type PlanCard = { row: Row; line: string; mark: "none" | "amber"; facts: string[]; buttons: PlanButton[] };

const btn = (id: PlanButtonId, kind: PlanButton["kind"]): PlanButton => ({ id, kind, label: S.plan.buttons[id] });
const canBuyMax = (s: PlanStatus): boolean => s.checkout.max_monthly || s.checkout.max_yearly;
const tierName = (t: Tier): string => (t === "max" ? S.plan.max : t === "pro" ? S.plan.pro : S.plan.free);

/** The Plan card on Account. */
export function planCard(s: PlanStatus, given: Usage | null, now: Date = new Date()): PlanCard {
  const u = usageNow(given, now);
  const row = planRow(s, u, now);
  const limit = limitOf(u);
  const card = (line: string, facts: string[], buttons: PlanButton[], mark: PlanCard["mark"] = "none"): PlanCard => ({ row, line, mark, facts, buttons });
  const billing = (kind: PlanButton["kind"]) => (s.portal ? [btn("billing", kind)] : []);
  const use = s.monthUse !== null ? [S.plan.monthUse(Math.round(s.monthUse * 100))] : [];
  switch (row) {
    // Payments off: exactly the card before payments. Nothing to buy.
    case "off": return card(S.plan.earlyAccess, [S.plan.nothingCharged], []);
    case "signedOut": return card(S.plan.signInFirst, [S.plan.signInWhy], []);
    case "offline": return card(S.plan.offlineLine(tierName(s.plan)), [S.plan.offlineWhy], [btn("checkAgain", "secondary")], "amber");
    case "freeNew": return card(S.plan.freeNew(limit), [], [btn("getPro", "primary")]);
    case "free": return card(S.plan.freeUsed(u?.used ?? 0, limit), [], [btn("getPro", "primary")]);
    case "freeLast": return card(S.plan.freeUsed(u?.used ?? 0, limit), [S.plan.lastFree(nextMonth(u))], [btn("getPro", "primary")]);
    case "freeLimit": return card(S.plan.limitLine(limit), [S.plan.backOn(nextMonth(u))], [btn("getPro", "primary")]);
    case "paid": return card(S.plan.onPlan(tierName(s.plan)), [...(s.renewsOn ? [S.plan.renewsOn(dayWords(s.renewsOn, now))] : []), ...use],
      [...(s.plan === "pro" && canBuyMax(s) ? [btn("getMax", "secondary")] : []), ...billing("secondary")]);
    case "pastDue": return card(S.plan.pastDue, [S.plan.keepsUntil(tierName(s.plan), dayWords(s.until ?? "", now))], billing("primary"), "amber");
    case "cancelling": return card(S.plan.endsOn(tierName(s.plan), dayWords(s.until ?? "", now)), [S.plan.cancelledWhy], billing("secondary"));
    case "onHold": return card(S.plan.onHold, [S.plan.onHoldWhy], billing("primary"), "amber");
  }
}

// ---------- the gate as the pages see it ----------

/** Does the plan cover paid features (Ship, Recaps, extra water colours)? Always with payments off: nobody is gated. */
export const proCovers = (s: PlanStatus): boolean => !s.paymentsOn || s.plan !== "free";
/** Is this Mac at its free fix limit now? Never with payments off or on a paid plan. */
export const atLimit = (s: PlanStatus, given: Usage | null, now: Date = new Date()): boolean => {
  const u = usageNow(given, now);
  return !proCovers(s) && !!u && u.used >= limitOf(u);
};
/** The one quiet line under Fix it on Home before the last free fix, or none. */
export function lastFreeLine(s: PlanStatus, given: Usage | null, now: Date = new Date()): string | null {
  const u = usageNow(given, now);
  if (proCovers(s) || !u) return null;
  return limitOf(u) - u.used === 1 ? S.plan.lastFree(nextMonth(u)) : null;
}

export type ProFeature = "ship" | "recaps" | "looks";
/** A small Pro tag shows on a paid feature only while payments are on and the plan does not cover it. */
export const proTag = (_f: ProFeature, s: PlanStatus): boolean => !proCovers(s);

/** "Looks" in Pro means extra water colours only: every water but the usual one. */
export const USUAL_WATER = "ocean";
export const PRO_WATERS: readonly string[] = WATERS.filter((w) => w !== USUAL_WATER);
export function proOnly(key: string, value: unknown): boolean {
  return key === "look.water" && typeof value === "string" && PRO_WATERS.includes(value);
}

export type LimitReason = "fixes" | "ship" | "recaps" | "looks";
/** What the engine said it did not start (plan.limit), or what a page saw it should not send. */
export type LimitView = { reason: LimitReason; resetsOn?: string; command?: string };
export type LimitCard = { lines: string[]; buttons: PlanButton[] };
/** The limit card on Home and the card behind a Pro tag: calm, never an error, always a way out (Not now). */
export function limitCard(v: LimitView, _s: PlanStatus, given: Usage | null, now: Date = new Date()): LimitCard {
  const u = usageNow(given, now);
  const out = [btn("getPro", "primary"), btn("notNow", "quiet")];
  if (v.reason === "fixes") {
    const back = dayWords(v.resetsOn ?? u?.resetsOn ?? "");
    return { lines: [S.plan.limitLine(limitOf(u)), S.plan.limitBack(back)], buttons: out };
  }
  return { lines: [S.plan.partOfPro[v.reason], S.plan.stillFree], buttons: out };
}
/** Which plan.limit events get a card: a recap is asked by Home on its own, never by a press, so it never shows one. */
export const limitShown = (v: LimitView): boolean => v.reason !== "recaps";

// ---------- the plans sheet: Pro and Max ----------

/** `was`: M141 early bird, the real price after the launch, crossed out beside the launch price (never an invented one). */
export type Choice = { item: Item; label: string; ready: boolean; was?: string };
export type PlanOffer = { tier: "pro" | "max"; title: string; lines: string[]; choices: Choice[] };
/** The plans sheet: Pro and Max, each with Yearly first, then Monthly, priced from prices.json. On Pro, only Max (a move
 *  up). A choice shows only with its price set; it is ready only when the shell says the server can sell it now. */
export function plansSheet(s: PlanStatus, p: Prices = PRICES): { plans: PlanOffer[]; lines: string[]; ready: boolean } {
  const l = S.m79.includes;
  const now = proPrices(s, p), launch = launchLine(s, p);
  const wasOf = (item: Item): string | undefined => {
    const after = !now.launch ? null : item === "pro_monthly" ? p.proMonthlyAfterLaunch : item === "pro_yearly" ? p.proYearlyAfterLaunch : null;
    return after ? money(after, p) : undefined;
  };
  const choice = (item: Item, term: "yearly" | "monthly", price: number | null): Choice[] => {
    if (!price) return [];
    const was = wasOf(item);
    return [{ item, label: S.plan.choose(term === "yearly" ? S.plan.yearly : S.plan.monthly, term === "yearly" ? S.m79.perYear(money(price, p)) : S.m79.perMonth(money(price, p))), ready: s.paymentsOn && s.checkout[item], ...(was ? { was } : {}) }];
  };
  const pro: PlanOffer = { tier: "pro", title: S.plan.pro, lines: [...(launch ? [launch] : []), ...l.pro], choices: [...choice("pro_yearly", "yearly", now.yearly), ...choice("pro_monthly", "monthly", now.monthly)] };
  const max: PlanOffer = { tier: "max", title: S.plan.max, lines: [...l.max], choices: [...choice("max_yearly", "yearly", p.maxYearly), ...choice("max_monthly", "monthly", p.maxMonthly)] };
  const plans = (s.plan === "pro" ? [max] : [pro, max]).filter((o) => o.choices.length > 0);
  const ready = plans.some((o) => o.choices.some((c) => c.ready));
  return { plans, ready, lines: [S.plan.usPrices, ...(s.plan === "pro" ? [S.plan.moveUp] : []), ready ? S.plan.opensBrowser : S.plan.notReady] };
}

/** The shell's short reason word, in calm words. Never the raw error. */
export function planProblem(e: unknown): string {
  const word = String(e instanceof Error ? e.message : e ?? "").trim();
  return S.plan.problems[word] ?? S.plan.problems.other;
}
/** Delete everything never asks about a paid plan any more (it lives on the account), so no reason here comes from it. */
export const proDeleteProblem = (_e: unknown): string | null => null;

// ---------- Delete everything ----------

/** What the wipe screen hears about the plan: always null now (the plan lives on the Squibby account, not on this Mac). */
export type ProInventory = { fixCountResets: boolean } | null;
export function proInventoryFrom(v: unknown): ProInventory {
  if (!v || typeof v !== "object") return null;
  return { fixCountResets: (v as Record<string, unknown>).fixCountResets !== false };
}
/** Never asked: deleting this Mac's data cannot touch the plan. */
export const askTurnOffPro = (_p: ProInventory): boolean => false;
/** What Delete everything keeps: the projects, and the plan (on the account). */
export function deleteKeeps(_p: ProInventory, _turnOffPro: boolean): string[] {
  return [S.dangerKeepsProjects, S.plan.keptPlan];
}
/** What it deletes that is the plan's: the free fix count starts again (it lives with the engine's data). */
export const deleteGoesPro = (p: ProInventory): string[] => (p?.fixCountResets ? [S.plan.fixCountGoes] : []);

// ---------- what each plan includes, and the one time report ----------

export type Includes = { id: "free" | "pro" | "max" | "report"; title: string; price: string; lines: string[] };
/** What Free, Pro, Max and the report include: the one list (strings.ts S.m79.includes), each priced from prices.json.
 *  Shown only while payments are on. */
export function planIncludes(s: PlanStatus, p: Prices = PRICES): Includes[] {
  if (!s.paymentsOn) return [];
  const t = S.m79.includesTitle, l = S.m79.includes;
  return [
    { id: "free", title: t.free, price: "", lines: [...l.free] },
    ...(proPrices(s, p).monthly ? [{ id: "pro" as const, title: t.pro, price: S.m79.perMonth(money(proPrices(s, p).monthly!, p)), lines: [...l.pro] }] : []),
    ...(p.maxMonthly ? [{ id: "max" as const, title: t.max, price: S.m79.perMonth(money(p.maxMonthly, p)), lines: [...l.max] }] : []),
    ...(p.reportOnce ? [{ id: "report" as const, title: t.report, price: S.m79.once(money(p.reportOnce, p)), lines: [...l.report] }] : []),
  ];
}

/** The shell's report_status, read with care: anything odd reads as payments off (nothing offered, nothing gated). */
export type ReportStatus = { paymentsOn: boolean; needed: boolean; checkout: boolean };
export function reportStatusFrom(v: unknown): ReportStatus {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || o.paymentsOn !== true) return { paymentsOn: false, needed: false, checkout: false };
  return { paymentsOn: true, needed: o.needed === true, checkout: o.checkout === true };
}
/** What the Share report panel offers about buying the report: nothing unless payments are on and the plan does not
 *  include it. Then the answer stays free and only saving the file is offered for a price. */
export function reportOffer(r: ReportStatus, p: Prices = PRICES): { show: boolean; line: string; buy: string; ready: boolean } {
  if (!r.paymentsOn || !r.needed || !p.reportOnce) return { show: false, line: "", buy: "", ready: false };
  return { show: true, line: S.m79.reportNeeded, buy: S.m79.reportBuy(S.m79.once(money(p.reportOnce, p))), ready: r.checkout };
}
