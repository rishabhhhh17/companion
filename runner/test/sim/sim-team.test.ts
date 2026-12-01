// M129 persona: a team lead and a teammate. Both sign in with Google (a stand in Google on this Mac), the lead makes a team,
// invites the teammate, sets a house rule, the teammate shares a receipt, the lead reads it, a receipt is shared as a link
// and taken down. The engine's real clients (runner/src/team.ts, receiptlinks.ts) talk to the real server code
// (usage-proxy/src/worker.ts) running in this test on its stand in storage: no network, no real account.
//
// The engine's team.* and receipt.share* commands are these clients' calls one for one (runner/src/main.ts): team.make ->
// make, team.join -> join, team.rules -> setRules, team.invite -> newInvite, team.share -> setShare (a finished task then
// posts its summary: share), team.remove -> remove, team.leave -> leave (team.show -> refresh); receipt.share -> share, receipt.shares -> list, receipt.unshare -> remove.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { handle, type Env } from "../../../usage-proxy/src/worker.ts";
import { GOOGLE_SIGNIN_PATH, NONCE_PATH } from "../../../usage-proxy/src/account-routes.ts";
import { FakeNamespace } from "../../../usage-proxy/test/fake-do.ts";
import { claimsAt, keyPair, signIdToken, type Key } from "../../../usage-proxy/test/google-stand-in.ts";
import { receiptSummary, TeamClient } from "../../src/team.ts";
import { ReceiptLinks } from "../../src/receiptlinks.ts";
import { cleanUp, tmp } from "./harness.ts";
// The app's own share page (loaded by path, as the bug bash does, so the runner's type check stays out of the page files).
const SHARE = "../../../app/src/shareReceipt.ts", REPORT = "../../../app/src/goLiveReport.ts";
const share = await import(SHARE) as Record<string, (...a: any[]) => any>;
const report = await import(REPORT) as Record<string, (...a: any[]) => any>;

const HOST = "127.0.0.1:8787";   // the stand in Google's keys are only ever trusted for a local run
let KEY: Key;
let keys: ReturnType<typeof Bun.serve>;
beforeAll(async () => {
  KEY = await keyPair("kid-sim-team");
  keys = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => Response.json({ keys: [KEY.jwk] }) });
});
afterAll(() => { keys.stop(true); cleanUp(); });

function server() {
  const kv = new Map<string, string>();
  const env = {
    STORE: new FakeNamespace(), METADATA_USER_ID_SECRET: "sim-team-secret-0123456789abcdef0123456789", GOOGLE_CLIENT_ID: "sim.apps.googleusercontent.com",
    GOOGLE_KEYS_URL: `http://127.0.0.1:${keys.port}/certs`, TEAMS_ON: "on", SHARE_ON: "on",
    RECEIPTS: { get: async (k: string) => kv.get(k) ?? null, put: async (k: string, v: string) => { kv.set(k, v); }, delete: async (k: string) => { kv.delete(k); } },
  } as unknown as Env;
  // The clients only talk https; here every request goes straight into the real Worker.
  const fetchFn = ((url: string | URL, init?: RequestInit) => handle(new Request(String(url), init), env, { waitUntil: () => {} })) as unknown as typeof fetch;
  const signIn = async (sub: string): Promise<string> => {
    const send = (path: string, init: RequestInit = {}) => handle(new Request(`http://${HOST}${path}`, init), env, { waitUntil: () => {} });
    const { nonce } = await (await send(NONCE_PATH)).json() as { nonce: string };
    const idToken = await signIdToken(KEY, claimsAt(Date.now(), { aud: env.GOOGLE_CLIENT_ID, azp: env.GOOGLE_CLIENT_ID, nonce, sub, email: `${sub}@example.com` }));
    const r = await send(GOOGLE_SIGNIN_PATH, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken }) });
    expect(r.status).toBe(200);
    return ((await r.json()) as { token: string }).token;
  };
  return { fetchFn, signIn, kv };
}

describe("persona: the team lead", () => {
  test("sign in, make a team, invite, rules, share a receipt, read it, share a link and take it down", async () => {
    const s = server();
    const ana = await s.signIn("1001"), jon = await s.signIn("1002");
    const base = `https://${HOST}`;
    const lead = new TeamClient({ dir: tmp("ana"), auth: async () => ({ token: ana, base }), fetchFn: s.fetchFn });
    const mate = new TeamClient({ dir: tmp("jon"), auth: async () => ({ token: jon, base }), fetchFn: s.fetchFn });

    // team.make
    const made = await lead.make("bloom studio", "Ana");
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    // team.join, with the invite the lead passed on
    expect((await mate.join(made.invite, "Jon")).ok).toBe(true);
    // team.show: both see each other
    const view = await lead.refresh();
    expect(view.ok && view.view.members.map((m: { name: string }) => m.name).sort()).toEqual(["Ana", "Jon"]);
    // team.rules: the lead's house rule reaches the teammate
    expect((await lead.setRules([{ kind: "never_edit", pattern: "billing/**" }])).ok).toBe(true);
    const seenByJon = await mate.refresh();
    expect(seenByJon.ok && seenByJon.view.rules).toEqual([{ kind: "never_edit", pattern: "billing/**" }]);
    // team.share: off by default, so nothing leaves until the teammate turns sharing on (rule 13)
    const summary = receiptSummary({ project: "/Users/jon/Code/bloom", tool: "cursor", label: "Add a pricing page", changed: 2, proof: "passed", ended: "done", undone: false,
      checks: [{ label: "Tests", status: "passed" }, { label: "Opening it in a browser", status: "passed" }], flags: [] });
    expect((await mate.share(summary)).ok).toBe(false);
    mate.setShare(true);
    expect((await mate.share(summary)).ok).toBe(true);
    // The lead reads it: plain summary only, the folder said by its last name only
    const list = await lead.receipts();
    expect(list.ok).toBe(true);
    const shared = JSON.stringify(list.ok ? list.j.receipts : []);
    expect(shared).toContain("Add a pricing page");
    expect(shared).toContain("bloom");
    expect(shared).not.toContain("/Users/jon");
    // team.invite: a fresh invite; team.remove and team.leave
    expect((await lead.newInvite()).ok).toBe(true);
    expect((await lead.remove("Jon")).ok).toBe(true);
    const after = await lead.refresh();
    expect(after.ok && after.view.members.map((m: { name: string }) => m.name)).toEqual(["Ana"]);

    // receipt.share / receipt.shares / receipt.unshare
    const links = new ReceiptLinks({ dir: tmp("links"), auth: async () => ({ token: ana, base }), fetchFn: s.fetchFn });
    // The page is the one the app's Share button makes (app/src/shareReceipt.ts), from a History row.
    const doc = share.shareFromTask!({ id: 1, label: "Add a pricing page", status: "done", usd: 0.2, startedAt: "2026-12-02T10:00:00Z", endedAt: "2026-12-02T10:03:00Z", checkpoint: "cp_1", changed: 2, proof: "passed" }, "/Users/ana/Code/bloom", new Date("2026-12-02T10:05:00Z"));
    const html = share.receiptHtml!(doc, report.readPalette!((n: string) => (n.includes("paper") ? "#ffffff" : "#16181d")));
    expect(html).not.toContain("/Users/ana");
    const shareOut = await links.share(html, doc.title);
    expect(shareOut).toMatchObject({ ok: true });
    expect(links.list().length).toBe(1);
    if (shareOut.ok) {
      const id = links.list()[0]!.id;
      expect((await links.remove(id)).ok).toBe(true);
      expect(links.list()).toEqual([]);
    }
    expect((await lead.leave()).ok).toBe(true);
    expect(lead.state()).toBeNull();
  }, 60_000);

  test("signed out or offline, every call says so plainly and nothing is half done", async () => {
    const out = new TeamClient({ dir: tmp("none"), auth: async () => null });
    expect(await out.make("x", "Me")).toMatchObject({ ok: false, reason: "signIn" });
    const offline = new TeamClient({ dir: tmp("off"), auth: async () => ({ token: "cmp_x", base: `https://${HOST}` }), fetchFn: (async () => { throw new Error("no network"); }) as unknown as typeof fetch });
    expect(await offline.make("x", "Me")).toMatchObject({ ok: false, reason: "offline" });
    expect(offline.state()).toBeNull();
  });
});
