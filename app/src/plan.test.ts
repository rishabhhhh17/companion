// The plan on the pages (M138: the plan lives on the Squibby account). Every row of the Plan card has its words and buttons;
// Pro and Max on the plans sheet; every card has at most one main button and a way out; no dollar amount outside
// prices.json; and with payments off the pages behave exactly as before: Early access, no tag, no gate, no limit card.
import { afterAll, beforeAll, describe, expect, setSystemTime, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  askTurnOffPro, atLimit, dayWords, deleteGoesPro, deleteKeeps, FREE_FIXES, lastFreeLine, limitCard, limitShown, OFF, planCard, planIncludes, planProblem,
  planRow, plansSheet, pricesAgree, PRICES, proCovers, proDeleteProblem, proInventoryFrom, proOnly, proTag, PRO_WATERS, reportOffer, reportStatusFrom,
  statusFrom, usageFrom, usageNow, yearlySaves, type LimitView, type PlanStatus, type Row, type Usage, proPrices, launchLine,
} from "./plan.ts";
import { WATERS } from "./lookfeel.ts";
import { initial, reduce } from "./model.ts";
import { S } from "./strings.ts";
import { shellSource } from "../dom/sourceText.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

// The fixtures say the month resets on 2026-11-01; they run on the day they were written for.
beforeAll(() => setSystemTime(new Date(2026, 9, 31, 12, 0, 0)));
afterAll(() => setSystemTime());
/** What the shell sends with payments on (account.rs status_json), changed where a case needs it. */
const on = (o: Record<string, unknown> = {}): PlanStatus => statusFrom({
  signedIn: true, paymentsOn: true, offline: false, plan: "free", state: "free", until: null, renewsOn: null, use: { today: 0, month: 0.2 },
  checkout: { proMonthly: true, proYearly: true, maxMonthly: true, maxYearly: true, report: true }, portal: false, launchPrice: true, ...o,
});
const paid = (plan: "pro" | "max", o: Record<string, unknown> = {}) => on({ plan, state: "active", renewsOn: "2026-12-03T00:00:00.000Z", portal: true,
  checkout: { proMonthly: false, proYearly: false, maxMonthly: plan === "pro", maxYearly: plan === "pro", report: false }, ...o });
const use = (used: number, everUsed = used > 0): Usage => ({ used, limit: 3, resetsOn: "2026-11-01", everUsed });

const ROWS: [Row, PlanStatus, Usage | null][] = [
  ["off", { ...OFF, signedIn: true }, null],
  ["signedOut", on({ signedIn: false }), null],
  ["offline", paid("pro", { offline: true }), null],
  ["freeNew", on(), use(0)],
  ["free", on(), use(1)],
  ["freeLast", on(), use(2)],
  ["freeLimit", on(), use(3)],
  ["paid", paid("pro"), null],
  ["paid", paid("max"), null],
  ["pastDue", paid("pro", { state: "past_due", until: "2026-11-10T00:00:00.000Z" }), null],
  ["cancelling", paid("max", { state: "cancelling", until: "2026-11-30T00:00:00.000Z" }), null],
  ["onHold", on({ state: "on_hold" }), null],
  // M141: signed out is signed out, even before payments open (the switch is read from the account).
  ["signedOut", OFF, null],
];

describe("payments off: the pages behave exactly as before", () => {
  test("the shell's off status, nothing at all, or anything odd reads as payments off", () => {
    for (const v of [undefined, null, "", 0, {}, { paymentsOn: "true", plan: "max" }, { paymentsOn: 1 }]) expect(statusFrom(v)).toEqual(OFF);
    expect(statusFrom({ signedIn: true, paymentsOn: false, plan: "pro" })).toEqual({ ...OFF, signedIn: true });
  });
  test("the Plan card is Early access, whatever the count says", () => {
    for (const u of [null, use(0), use(3)]) expect(planCard({ ...OFF, signedIn: true }, u)).toEqual({ row: "off", line: "Early access", mark: "none", facts: ["Nothing is charged. You'll be told before that changes."], buttons: [] });
  });
  test("no gate, no tag, no line under Fix it, no plans and no report offer", () => {
    for (const u of [null, use(2), use(3)]) { expect(atLimit(OFF, u)).toBe(false); expect(lastFreeLine(OFF, u)).toBeNull(); }
    expect(proTag("ship", OFF)).toBe(false);
    expect(proCovers(OFF)).toBe(true);
    expect(plansSheet(OFF).ready).toBe(false);
    expect(planIncludes(OFF)).toEqual([]);
    expect(reportOffer(reportStatusFrom({ paymentsOn: false, needed: true, checkout: true })).show).toBe(false);
  });
  test("Home: the limit card needs payments on, the Pro tag needs a plan without one, and the recap is asked as before", () => {
    const card = read("./card.tsx");
    expect(card).toContain("const proLimit = pro.paymentsOn ? m.proLimit ?? null : null;");
    expect(card).toContain('const shipTags = proTag("ship", pro);');
    expect(card).toContain("else if (proCovers(planNow())) void sendQuiet(askRecap(");
    expect(card).toContain('if (a === "fix" && atFreeLimit(pro, usage))');
  });
});

describe("the status from the account server", () => {
  test("Free, Pro and Max, and anything odd is never paid", () => {
    expect(paid("max").plan).toBe("max");
    expect(on({ plan: "platinum" }).plan).toBe("free");
    expect(on({ plan: "pro", state: "weird" }).state).toBe("active");
    expect(on({ until: "<script>" }).until).toBeNull();
    expect(on({ use: { month: 7 } }).monthUse).toBe(1);
    expect(on({ checkout: { proMonthly: "yes" } }).checkout.pro_monthly).toBe(false);
  });
});

describe("the Plan card, every row", () => {
  test("each case lands on its row", () => {
    for (const [row, s, u] of ROWS) expect(planRow(s, u), row).toBe(row);
  });
  test("the words and buttons of the paid rows", () => {
    expect(planCard(paid("pro"), null)).toMatchObject({ line: "Pro.", facts: ["Renews on 3 Dec.", "20% of this month's included AI used."] });
    expect(planCard(paid("pro"), null).buttons.map((b) => b.label)).toEqual(["Move to Max", "Open billing"]);
    expect(planCard(paid("max"), null).buttons.map((b) => b.label)).toEqual(["Open billing"]);
    expect(planCard(ROWS[9][1], null)).toMatchObject({ line: "Your last payment did not go through.", mark: "amber", facts: ["Pro stays on until 10 Nov. Update your card in billing."] });
    expect(planCard(ROWS[10][1], null).line).toBe("Max ends on 30 Nov.");
    expect(planCard(ROWS[11][1], null)).toMatchObject({ line: "Your plan is on hold.", mark: "amber" });
    expect(planCard(ROWS[2][1], null).buttons.map((b) => b.id)).toEqual(["checkAgain"]);
    expect(planCard(ROWS[1][1], null).buttons).toEqual([]);
  });
  test("every row: one line, at most two facts, at most one main button, plain words, no dash, no key and no trial", () => {
    for (const [row, s, u] of ROWS) {
      const c = planCard(s, u);
      expect(c.facts.length, row).toBeLessThanOrEqual(2);
      expect(c.buttons.filter((b) => b.kind === "primary").length, row).toBeLessThanOrEqual(1);
      for (const w of [c.line, ...c.facts, ...c.buttons.map((b) => b.label)]) { expect(w, row).not.toMatch(/—|–| - /); expect(w.toLowerCase(), row).not.toMatch(/\bkey\b|trial|license/); }
    }
  });
});

describe("Home: the limit card, the last free fix line and the Pro tags", () => {
  test("the limit card: calm lines, See plans, and Not now as the way out", () => {
    const c = limitCard({ reason: "fixes", resetsOn: "2026-11-01" }, on(), use(3));
    expect(c.lines).toEqual(["You have used this month's 3 free fixes.", "They come back on 1 Nov. Checking your project, Undo and Stop still work."]);
    expect(c.buttons.map((b) => b.id)).toEqual(["getPro", "notNow"]);
    expect(limitCard({ reason: "ship" }, on(), null).lines[0]).toBe("Ship with rollback is part of Pro.");
    expect(limitShown({ reason: "recaps" })).toBe(false);
  });
  test("the gate: only Free with payments on; Pro and Max both cover", () => {
    expect(atLimit(on(), use(3))).toBe(true);
    for (const s of [paid("pro"), paid("max")]) { expect(atLimit(s, use(3))).toBe(false); expect(proTag("looks", s)).toBe(false); }
    expect(lastFreeLine(on(), use(2))).toBe("Last free fix this month. More on 1 Nov.");
    expect(proOnly("look.water", PRO_WATERS[0])).toBe(true);
    expect(proOnly("look.water", "ocean")).toBe(false);
    expect(WATERS).toContain("ocean");
  });
  test("the month resets on the 1st, local time, on the pages too", () => {
    const full = use(3), after = new Date(2026, 10, 1, 0, 0, 1);
    expect(atLimit(on(), full, after)).toBe(false);
    expect(usageNow(full, after)).toEqual({ used: 0, limit: 3, resetsOn: "2026-12-01", everUsed: true });
  });
});

describe("the plans sheet: Pro and Max", () => {
  test("Free sees Pro and Max, each Yearly first, at the prices in prices.json", () => {
    const sh = plansSheet(on());
    expect(sh.plans.map((p) => p.tier)).toEqual(["pro", "max"]);
    expect(sh.plans[0].choices.map((c) => [c.item, c.label, c.ready])).toEqual([["pro_yearly", "Yearly, $180 a year", true], ["pro_monthly", "Monthly, $19 a month", true]]);
    expect(sh.plans[1].choices.map((c) => [c.item, c.label])).toEqual([["max_yearly", "Yearly, $360 a year"], ["max_monthly", "Monthly, $39 a month"]]);
    expect(sh.ready).toBe(true);
    expect(sh.lines).toContain(S.plan.opensBrowser);
  });
  test("Pro sees only Max, with the move up line; nothing ready means checkout is not ready", () => {
    const sh = plansSheet(paid("pro"));
    expect(sh.plans.map((p) => p.tier)).toEqual(["max"]);
    expect(sh.lines).toContain(S.plan.moveUp);
    expect(plansSheet(on({ checkout: {} })).lines).toContain(S.plan.notReady);
  });
  test("what Max includes is only what is built: 4x the allowance, the strongest model, the strong review, 2x at once", () => {
    expect(S.m79.includes.max).toEqual(["Everything in Pro", "Four times the AI included each month", "The strongest Claude by default, and the strongest review on every change", "Twice as many AI requests at once"]);
    expect(read("../../usage-proxy/src/plans.ts")).toMatch(/max: \{ name: "max", dailyUsd: 3, monthlyUsd: 20, inFlight: 8 \}/);
    expect(read("../../usage-proxy/src/plans.ts")).toMatch(/pro: \{ name: "pro", dailyUsd: 0\.75, monthlyUsd: 5, inFlight: 4 \}/);
    expect(planIncludes(on()).map((x) => [x.id, x.price])).toEqual([["free", ""], ["pro", "$19 a month"], ["max", "$39 a month"], ["report", "$29 one time"]]);
  });
  test("the prices agree with themselves: each year is cheaper than twelve months, Max costs more than Pro", () => {
    expect(PRICES).toEqual({ symbol: "$", proMonthly: 19, proYearly: 180, maxMonthly: 39, maxYearly: 360, reportOnce: 29, proMonthlyAfterLaunch: 25, proYearlyAfterLaunch: 240, launchSeats: 500 });
    expect(pricesAgree()).toBe(true);
    expect(yearlySaves(19, 180)).toBe(21);
    expect(yearlySaves(19, 300)).toBeNull();
    expect(pricesAgree({ ...PRICES, maxMonthly: 10 })).toBe(false);
  });
});

describe("the report and Delete everything", () => {
  test("the report offer shows only with payments on and the plan not including it", () => {
    expect(reportOffer(reportStatusFrom({ paymentsOn: true, needed: true, checkout: true }))).toMatchObject({ show: true, buy: "Get this report, $29 one time", ready: true });
    expect(reportOffer(reportStatusFrom({ paymentsOn: true, needed: false, checkout: true })).show).toBe(false);
  });
  test("Delete everything never asks about the plan: it lives on the account", () => {
    expect(askTurnOffPro(proInventoryFrom({ fixCountResets: true }))).toBe(false);
    expect(deleteKeeps(null, false)).toEqual([S.dangerKeepsProjects, S.plan.keptPlan]);
    expect(deleteGoesPro(proInventoryFrom({}))).toEqual([S.plan.fixCountGoes]);
    expect(proDeleteProblem("proUnreachable")).toBeNull();
  });
});

describe("what could not be done, in calm words", () => {
  test("each of the shell's reason words has its line, and anything else is a plain try again", () => {
    for (const w of ["signIn", "refused", "noBilling", "alreadyHas", "notReady", "portalNotReady", "unreachable", "browser", "notCard", "reportNotBought"]) expect(planProblem(w), w).not.toBe(S.plan.problems.other);
    expect(planProblem("something from elsewhere")).toBe(S.plan.problems.other);
    expect(planProblem(new Error("signIn"))).toBe(S.plan.problems.signIn);
  });
});

describe("the page model: plan.usage and plan.limit", () => {
  test("plan.usage is kept, and anything odd is not", () => {
    const m = reduce(initial(), { type: "plan.usage", used: 2, limit: 3, resetsOn: "2026-11-01", everUsed: true });
    expect(m.proUsage).toEqual({ used: 2, limit: 3, resetsOn: "2026-11-01", everUsed: true });
    expect(reduce(m, { type: "plan.usage", used: "x" }).proUsage).toEqual(m.proUsage);
    expect(usageFrom({ used: 1, limit: 3, resetsOn: "2026-11-01" })?.everUsed).toBe(true);
  });
  test("plan.limit shows the card; Not now, new work and another folder close it", () => {
    let m: ReturnType<typeof initial> = { ...initial(), followUp: "sending" };
    m = reduce(m, { type: "plan.limit", reason: "fixes", resetsOn: "2026-11-01", command: "agent.send", agent: "a" });
    expect(m.proLimit).toEqual({ reason: "fixes", resetsOn: "2026-11-01", command: "agent.send" } satisfies LimitView);
    expect(reduce(m, { type: "ui.proLimitClosed" }).proLimit).toBeNull();
    expect(reduce(m, { type: "ui.projectChanged", project: "/p" }).proLimit).toBeNull();
  });
  test("the dates", () => {
    expect(dayWords("2026-11-01")).toBe("1 Nov");
    expect(dayWords("2026-12-03T00:00:00.000Z")).toBe("3 Dec");
    expect(FREE_FIXES).toBe(3);
  });
});

describe("no card form, no web view, no network, no dollar amount, no key field", () => {
  const files = ["./plan.ts", "./planCard.tsx", "./usePlan.ts"].map((f) => [f, read(f)] as const);
  const code = (src: string) => src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join("\n");
  test("nothing here talks to Dodo or the server or draws a form; checkout and Manage plan go through the shell", () => {
    for (const [f, src] of files) expect(code(src), f).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|dodopayments\.com|DODO_|<iframe|<webview|<form|cardNumber|clipboard|type="password"/i);
    const tauri = read("./tauri.ts");
    for (const c of ["plan_status", "plan_open_checkout", "plan_open_portal", "report_status"]) {
      expect(tauri, c).toContain(`invoke("${c}"`);
      expect(shellSource(), c).toMatch(new RegExp(`[ ,]${c}[,\\]]`));
    }
    for (const gone of ["license_status", "license_activate", "trial_start", "report_activate"]) expect(tauri, gone).not.toContain(gone);
  });
  test("no timer in the plan's page code: it waits for the shell's event", () => {
    for (const [f, src] of files) expect(code(src), f).not.toMatch(/setInterval|setTimeout|requestAnimationFrame/);
  });
  test("no dollar amount outside prices.json: not in logic, not in strings.ts", () => {
    for (const [f, src] of [...files, ["./card.tsx", read("./card.tsx")] as const, ["./strings.ts", read("./strings.ts")] as const]) expect(code(src), f).not.toMatch(/\$\s?\d|\d+\s?(?:USD|dollars)/);
  });
  test("every button a plan card can show does something", () => {
    const card = read("./planCard.tsx");
    for (const id of ["getPro", "getMax", "billing", "checkAgain", "notNow"]) expect(card, id).toContain(`case "${id}":`);
    for (const [, s, u] of ROWS) for (const b of planCard(s, u).buttons) expect(Object.keys(S.plan.buttons)).toContain(b.id);
  });
});

describe("M139: Pro's launch price (founder, 3 Dec 2026)", () => {
  test("while the server says the launch is on: $19 and $180, with the line that says when it ends", () => {
    expect(proPrices(on())).toEqual({ monthly: 19, yearly: 180, launch: true });
    const sheet = plansSheet(on());
    expect(sheet.plans[0].choices.map((c) => c.label).join(" | ")).toContain("$19 a month");
    expect(sheet.plans[0].choices.map((c) => c.label).join(" | ")).toContain("$180 a year");
    expect(sheet.plans[0].lines[0]).toBe("Early bird price for the first 500 people on Pro: $19 a month or $180 a year, instead of $25 or $240. You keep it for as long as you stay on Pro.");
    // M141: the crossed out price is the real one after the launch, on Pro only; Max has none.
    expect(sheet.plans[0].choices.map((c) => [c.item, c.was])).toEqual([["pro_yearly", "$240"], ["pro_monthly", "$25"]]);
    expect(sheet.plans[1].choices.every((c) => c.was === undefined)).toBe(true);
  });
  test("once it is over (or an older server that never says it): $25 and $240, and no launch line", () => {
    for (const s of [on({ launchPrice: false }), on({ launchPrice: undefined }), on({ launchPrice: "true" })]) {
      expect(proPrices(s)).toEqual({ monthly: 25, yearly: 240, launch: false });
      expect(launchLine(s)).toBeNull();
      expect(plansSheet(s).plans[0].choices.every((c) => c.was === undefined)).toBe(true);   // nothing crossed out after the launch
      expect(plansSheet(s).plans[0].choices.map((c) => c.label).join(" | ")).toContain("$25 a month");
      expect(planIncludes(s).find((x) => x.id === "pro")?.price).toBe("$25 a month");
    }
  });
  test("Max and the report never have a launch price, and the launch is never spoken of without both regular prices higher", () => {
    expect(plansSheet(on()).plans[1].choices.map((c) => c.label).join(" | ")).toContain("$39 a month");
    expect(plansSheet(on({ launchPrice: false })).plans[1].choices.map((c) => c.label).join(" | ")).toContain("$39 a month");
    expect(proPrices(on(), { ...PRICES, proMonthlyAfterLaunch: 19 })).toEqual({ monthly: 19, yearly: 180, launch: false });
    expect(proPrices(on(), { ...PRICES, launchSeats: null })).toEqual({ monthly: 19, yearly: 180, launch: false });
    expect(launchLine(on(), { ...PRICES, proYearlyAfterLaunch: null })).toBeNull();
  });
  test("the regular prices agree with the plans: each year cheaper than twelve months, Max above Pro", () => {
    expect(yearlySaves(PRICES.proMonthlyAfterLaunch, PRICES.proYearlyAfterLaunch)).toBe(20);
    expect(PRICES.maxMonthly!).toBeGreaterThan(PRICES.proMonthlyAfterLaunch!);
  });
});
