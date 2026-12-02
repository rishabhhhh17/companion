// M133 (docs/milestones/M133-check-what-you-asked.md): a model reads the ask and proposes checks the hidden browser can run,
// so a project with no tests can honestly be proven (F34). Every promise it proposes must pass the same honesty gate as the
// rules' own: nothing the ask, the change or the project's real pages do not name. When the model is off, slow or wrong, the
// rules' promises stand alone.
import { describe, expect, test } from "bun:test";
import { askPromises, parseModelPromises, promisesFrom, stepFor, tryPromises, validPromise, type AskPromise } from "../src/review/promises.ts";
import type { FastLike } from "../src/lanes.ts";
import type { BrowserOptions, BrowserResult } from "../src/proof/browser.ts";

const lane = (text: string, o: { delayMs?: number; fail?: boolean; costUsd?: number } = {}): FastLike & { asked: string[] } => {
  const asked: string[] = [];
  return { asked, async run(req, _d, signal) {
    asked.push(req.text);
    if (o.delayMs) await new Promise((r, no) => { const t = setTimeout(r, o.delayMs); signal.addEventListener("abort", () => { clearTimeout(t); no(new Error("stopped")); }); });
    if (o.fail) throw new Error("lane down");
    return { text, costUsd: o.costUsd ?? 0.003 };
  } };
};
const ROUTES = ["/", "/about", "/pricing", "/contact"];

describe("M133: reading the model's promises", () => {
  test("only well formed promises the ask, the change or a real page names", () => {
    const ask = "add an about us page that says our story and a Get Started button in the header";
    const raw = JSON.stringify([
      { kind: "opens", path: "/about", say: "an about page opens at /about" },
      { kind: "shows", path: "/about", text: "our story", say: "“our story” shows on /about" },
      { kind: "presses", path: "/", label: "Get Started", say: "the Get Started button works" },
      { kind: "shows", path: "/about", text: "Founded in 1999", say: "made up words" },
      { kind: "opens", path: "/admin", say: "a page nobody asked for" },
      { kind: "deletes", path: "/", say: "not a kind" },
    ]);
    const got = parseModelPromises(raw, ask, [], ROUTES);
    expect(got.map((p) => p.say)).toEqual(["an about page opens at /about", "“our story” shows on /about", "the Get Started button works"]);
  });
  test("exact words only when the person said them as words (found by the paid run, 2 Dec): never a description", () => {
    const say = (text: string) => JSON.stringify([{ kind: "shows", path: "/", text, say: "x" }]);
    const ok = (ask: string, text: string) => parseModelPromises(say(text), ask, [], ROUTES).length === 1;
    expect(ok("change the headline to Grow your plants with us", "Grow your plants with us")).toBe(true);
    expect(ok("add a box that says Join our newsletter", "Join our newsletter")).toBe(true);
    expect(ok('add a line "Free shipping"', "Free shipping")).toBe(true);
    expect(ok("the button should say Log in", "Log in")).toBe(true);
    expect(ok("make the dashboard show a welcome message with the user's name", "welcome message with the user's name")).toBe(false);
    expect(ok("add a dark mode toggle in settings", "dark mode toggle")).toBe(false);
    expect(ok("add testimonials from customers", "testimonials")).toBe(false);
  });
  test("a link only when the ask asks for one; a button only by its own words (the paid run, 2 Dec)", () => {
    const one = (ask: string, p: object) => parseModelPromises(JSON.stringify([p]), ask, [], ROUTES).length === 1;
    const link = { kind: "links", path: "/", label: "about", to: "/about", say: "x" };
    expect(one("add an about us page", link)).toBe(false);
    expect(one("add an about page and link it in the menu", link)).toBe(true);
    const press = (label: string) => ({ kind: "presses", path: "/pricing", label, say: "x" });
    expect(one("add a Back to top button on the pricing page", press("Back to top"))).toBe(true);
    expect(one('add a button that says "Buy now" on pricing', press("Buy now"))).toBe(true);
    expect(one("add a dark mode toggle in settings", press("dark mode toggle"))).toBe(false);
  });
  test("an answer that is not JSON, or JSON in a code fence, or too many: handled", () => {
    expect(parseModelPromises("sorry, I can't", "x", [], ROUTES)).toEqual([]);
    const fenced = "```json\n" + JSON.stringify([{ kind: "opens", path: "/pricing", say: "/pricing opens" }]) + "\n```";
    expect(parseModelPromises(fenced, "add pricing", [], ROUTES)).toHaveLength(1);
    const many = JSON.stringify(Array.from({ length: 9 }, (_, i) => ({ kind: "opens", path: "/pricing", say: `p${i}` })));
    expect(parseModelPromises(many, "pricing", [], ROUTES).length).toBeLessThanOrEqual(5);
  });
  test("a plain site's page address with .html is allowed; a climb out with .. never is", () => {
    expect(validPromise({ kind: "opens", path: "/about.html", say: "x" }, "add an about page", [], ["/", "/about.html"])).toBe(true);
    expect(validPromise({ kind: "opens", path: "/../etc", say: "x" }, "add etc", [], ["/../etc"])).toBe(false);
  });
  test("a real page the ask names in other words is allowed; a page that exists nowhere is not", () => {
    const p: AskPromise = { kind: "opens", path: "/contact", say: "a contact page opens" };
    expect(validPromise(p, "add a way for people to reach us", [], ["/", "/contact"])).toBe(true);
    expect(validPromise(p, "add a way for people to reach us", [], ["/"])).toBe(false);
  });
});

describe("M134: server addresses are never page checks (found by the SaaS stress test, 2 Dec)", () => {
  test("an API or webhook address the ask names gives no 'opens' check, from the rules or the model", () => {
    const ask = "Add POST /api/stripe/webhook that checks the Stripe signature, and a /pricing page";
    expect(promisesFrom(ask, []).map((p) => p.path)).toEqual(["/pricing"]);
    expect(parseModelPromises(JSON.stringify([{ kind: "opens", path: "/api/stripe/webhook", say: "x" }]), ask, [], ROUTES)).toEqual([]);
    for (const path of ["/api", "/api/projects", "/trpc/user", "/graphql", "/_next/data", "/webhooks/stripe", "/auth/callback"]) {
      expect(validPromise({ kind: "opens", path, say: "x" }, `open ${path}`, [], [path])).toBe(false);
    }
  });
});

describe("M133: asking the model, and when not to", () => {
  const reply = JSON.stringify([{ kind: "opens", path: "/about", say: "an about page opens at /about" }, { kind: "shows", path: "/about", text: "our story", say: "“our story” shows on /about" }]);
  test("the rules' promises come first, the model's are added, at most five, each booked", async () => {
    const l = lane(reply), booked: number[] = [];
    const got = await askPromises({ ask: 'add an about us page that says our story, and a "Join" button', changed: ["src/pages/About.tsx"], routes: ROUTES, lane: l, book: (u) => booked.push(u), signal: new AbortController().signal });
    expect(got.map((p) => p.kind)).toEqual(["opens", "shows", "presses"]);
    expect(booked).toEqual([0.003]);
    // Only what the model needs: the ask, the page addresses and the changed file names. Never file contents.
    expect(l.asked[0]).toContain("add an about us page");
    expect(l.asked[0]).toContain("/about");
  });
  test("no lane, model off (checks only), off the record or no room: the rules alone, nothing sent", async () => {
    const l = lane(reply);
    const base = { ask: "add an about us page that says our story", changed: [], routes: ROUTES, book: () => {}, signal: new AbortController().signal };
    const rules = promisesFrom(base.ask, base.changed);
    for (const o of [{ lane: undefined }, { lane: l, off: true }]) expect(await askPromises({ ...base, ...o })).toEqual(rules);
    expect(l.asked).toEqual([]);
  });
  test("a slow or failing model is not waited for: the rules alone", async () => {
    const base = { ask: "add an about us page that says our story", changed: [], routes: ROUTES, book: () => {}, signal: new AbortController().signal };
    expect(await askPromises({ ...base, lane: lane(reply, { fail: true }) })).toEqual(promisesFrom(base.ask, []));
    const t0 = Date.now();
    expect(await askPromises({ ...base, lane: lane(reply, { delayMs: 10_000 }), timeoutMs: 200 })).toEqual(promisesFrom(base.ask, []));
    expect(Date.now() - t0).toBeLessThan(2_000);
  });
});

describe("M133: cleaner checks in the browser", () => {
  const ok = (url: string): BrowserResult => ({ ok: true, problems: [], consoleErrors: [], failedRequests: [], visited: [url], ms: 1 });
  test("a promise step never carries the Settings hints, and presses no other buttons", async () => {
    const seen: BrowserOptions[] = [];
    await tryPromises("http://127.0.0.1:1/", [{ kind: "opens", path: "/about", say: "x" }], async (u, o) => { seen.push(o); return ok(u); },
      { expectText: ["Welcome"], press: "Start", click: "#go", timeoutMs: 5000, signInExpected: true });
    expect(seen.at(-1)).toMatchObject({ timeoutMs: 5000, signInExpected: true, clickButtons: false });
    expect(seen.at(-1)!.expectText).toBeUndefined();
    expect(seen.at(-1)!.press).toBeUndefined();
    expect(seen.at(-1)!.click).toBeUndefined();
  });
  test("a link must lead to its page; a press may say what must show after it", () => {
    expect(stepFor({ kind: "links", path: "/", label: "Pricing", to: "/pricing", say: "x" }).options).toMatchObject({ press: "Pricing", expectPath: "/pricing" });
    expect(stepFor({ kind: "presses", path: "/", label: "Show more", after: "Plan B", say: "x" }).options).toMatchObject({ press: "Show more", expectAfterPress: "Plan B" });
    expect(stepFor({ kind: "presses", path: "/", label: "Get Started", to: "/signup", say: "x" }).options).toMatchObject({ press: "Get Started", expectPath: "/signup" });
  });
  test("an app that shows the same page for any address: opening a page proves nothing, so could not check", async () => {
    const same = async (u: string): Promise<BrowserResult> => ({ ...ok(u), fingerprint: "the-app-shell" });
    const out = await tryPromises("http://127.0.0.1:1/", [{ kind: "opens", path: "/about", say: "/about opens" }, { kind: "shows", path: "/about", text: "our story", say: "words" }], same, {});
    expect(out[0]!.result).toBe("could_not_check");
    expect(out[1]!.result).toBe("kept");   // words are still a real check
    const real = async (u: string): Promise<BrowserResult> => ({ ...ok(u), fingerprint: u.includes("squibby-no-such-page") ? "not found" : "about" });
    expect((await tryPromises("http://127.0.0.1:1/", [{ kind: "opens", path: "/about", say: "/about opens" }], real, {}))[0]!.result).toBe("kept");
  });
});
