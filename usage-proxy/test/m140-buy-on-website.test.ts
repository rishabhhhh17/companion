// M140: buying on the website. The server signs the person in with Google itself (state in a signed cookie, PKCE, the server's
// nonce), opens the same Dodo checkout the app opens for the same account, and keeps no sign in token afterwards.
import { describe, expect, test } from "bun:test";
import { CHECKOUT_PATH, createBillingRoutes } from "../src/billing-routes.ts";
import { BUY_COOKIE, BUY_COOKIE_TTL_MS, BUY_PATH, BUY_RETURN_PATH, createBuyRoutes, openTrip, sealTrip } from "../src/buy-routes.ts";
import { parseDodoCatalog } from "../src/dodo.ts";
import { DODO_TEST_BASE } from "../src/dodo-api.ts";
import { createGoogleVerifier } from "../src/google.ts";
import { makeNonce } from "../src/nonce.ts";
import { verifiedOwner, OWNER_SIG_KEY } from "../src/owner-sig.ts";
import type { SafeEvent } from "../src/proxy.ts";
import { handle as workerHandle, type Env } from "../src/worker.ts";
import { FakeNamespace } from "./fake-do.ts";
import { claimsAt, googleKeys, keyPair, signIdToken } from "./google-stand-in.ts";
import { OWNER_SECRET } from "./owner-sig-fixture.ts";
import { TEST_STORES, type TestStore } from "./stores.ts";

const NOW = Date.UTC(2026, 11, 3, 9, 0, 0);
const WEB_ID = "5678-web.apps.googleusercontent.com";
const WEB_SECRET = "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-LEAK";
const TEST_KEY = "dodo_test_STAND-IN-KEY-MUST-NOT-LEAK-0000";
const SUB = "109876543210", OWNER = `google:${SUB}`, EMAIL = "pat@example.com";
const TOKEN_URL = "https://google.example/token";
const TABLE = JSON.stringify({ pdt_month: { item: "pro_monthly", plan: "pro" }, pdt_year: { item: "pro_yearly", plan: "pro" }, pdt_max_month: { item: "max_monthly", plan: "max" }, pdt_max_year: { item: "max_yearly", plan: "max" }, pdt_report: { item: "report", once: true } });
const CATALOG = (() => { const c = parseDodoCatalog(TABLE); if (!c.ok) throw new Error(c.message); return c.catalog; })();
const key = await keyPair("buy-test-key");

const b64url = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const sha256 = async (s: string) => b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));

type Rig = ReturnType<typeof rig>;
function rig(store: TestStore, o: { payments?: boolean; webSecret?: string | null; claims?: Record<string, unknown>; tokenStatus?: number } = {}) {
  const events: SafeEvent[] = [], dodoCalls: { url: string; body: any }[] = [], tokenCalls: URLSearchParams[] = [], dropped: string[] = [];
  const realDrop = store.dropToken.bind(store);
  store.dropToken = async (hash: string) => { dropped.push(hash); return realDrop(hash); };
  let challenge = "";
  const fetchStub = (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === TOKEN_URL) {
      const form = new URLSearchParams(String(init?.body));
      tokenCalls.push(form);
      if (o.tokenStatus) return new Response("{}", { status: o.tokenStatus });
      // Google checks the PKCE verifier against the challenge it was given, and the client secret.
      if ((await sha256(form.get("code_verifier") ?? "")) !== challenge || form.get("client_secret") !== WEB_SECRET) return new Response("{}", { status: 400 });
      return Response.json({ id_token: await signIdToken(key, claimsAt(NOW, { aud: WEB_ID, azp: WEB_ID, sub: SUB, email: EMAIL, nonce: rigNonce, ...o.claims })) });
    }
    dodoCalls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
    return url.includes("/change-plan") ? Response.json({}) : Response.json({ session_id: "cks_1", checkout_url: "https://test.checkout.dodopayments.com/session/cks_1" });
  }) as unknown as typeof fetch;
  let rigNonce = "";
  const log = (e: SafeEvent) => events.push(e);
  const billing = createBillingRoutes({
    store, now: () => NOW, log, paymentsOn: () => o.payments ?? true, provider: () => "dodo",
    catalog: () => CATALOG, dodoBase: () => DODO_TEST_BASE, dodoKey: () => TEST_KEY, fetch: fetchStub, ownerSecret: () => OWNER_SECRET,
  });
  const buy = createBuyRoutes({
    store, now: () => NOW, log, userIdSecret: OWNER_SECRET,
    webClientId: WEB_ID, ...(o.webSecret === null ? {} : { webClientSecret: o.webSecret ?? WEB_SECRET }),
    googleCheck: createGoogleVerifier({ clientId: WEB_ID, now: () => NOW, fetch: googleKeys(() => [key]) }),
    purchase: billing.purchase, paymentsOn: () => o.payments ?? true, fetch: fetchStub, tokenUrl: TOKEN_URL,
  });
  const get = async (path: string, cookie?: string) => (await buy(new Request(`https://api.example${path}`, cookie ? { headers: { cookie } } : {}), new URL(`https://api.example${path}`)))!;
  /** Press buy: Google's address, the cookie and what rode in it. */
  const press = async (item = "pro_monthly") => {
    const r = await get(`${BUY_PATH}?item=${item}`);
    expect(r.status).toBe(303);
    const google = new URL(r.headers.get("location")!);
    const cookie = r.headers.get("set-cookie")!.split(";")[0];
    challenge = google.searchParams.get("code_challenge")!;
    rigNonce = google.searchParams.get("nonce")!;
    return { google, cookie, state: google.searchParams.get("state")! };
  };
  /** Press buy and come back from Google with a code. */
  const buyAll = async (item = "pro_monthly") => {
    const p = await press(item);
    return { ...p, back: await get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`, p.cookie) };
  };
  return { store, events, dodoCalls, tokenCalls, dropped, get, press, buyAll, billing, setNonce: (n: string) => { rigNonce = n; } };
}

for (const kind of TEST_STORES) describe(`${kind.name}: buying on the website`, () => {
  test("GET /buy sends the browser to Google with state, PKCE and the server's nonce, in a signed HttpOnly cookie, and writes nothing", async () => {
    const r = rig(kind.make());
    const raw = await r.get(`${BUY_PATH}?item=pro_yearly`);
    expect(raw.status).toBe(303);
    const google = new URL(raw.headers.get("location")!);
    expect(google.origin + google.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    const q = Object.fromEntries(google.searchParams);
    expect(q).toMatchObject({ client_id: WEB_ID, redirect_uri: `https://api.example${BUY_RETURN_PATH}`, response_type: "code", scope: "openid email", code_challenge_method: "S256", prompt: "select_account" });
    expect(q.state.length).toBeGreaterThan(20);
    expect(q.code_challenge.length).toBe(43);
    expect(q.nonce).toMatch(/^v1\./);
    const set = raw.headers.get("set-cookie")!;
    expect(set).toMatch(new RegExp(`^${BUY_COOKIE}=`));
    for (const part of ["Path=/", "Secure", "HttpOnly", "SameSite=Lax", `Max-Age=${BUY_COOKIE_TTL_MS / 1000}`]) expect(set).toContain(part);
    const trip = await openTrip(set.split(";")[0].slice(BUY_COOKIE.length + 1), OWNER_SECRET, NOW);
    expect(trip).toMatchObject({ state: q.state, nonce: q.nonce, item: "pro_yearly", at: NOW });
    expect(await sha256(trip!.verifier)).toBe(q.code_challenge);
    expect(r.dodoCalls.length + r.tokenCalls.length).toBe(0);
  });

  test("an unknown item, payments off, or no web client: a small page, no Google, nothing charged", async () => {
    const bad = await rig(kind.make()).get(`${BUY_PATH}?item=pdt_month`);
    expect(bad.status).toBe(400);
    expect(await bad.text()).toContain("Nothing was charged");
    const off = await rig(kind.make(), { payments: false }).get(`${BUY_PATH}?item=pro_monthly`);
    expect(off.status).toBe(503);
    expect(await off.text()).toContain("Paying is not switched on yet");
    const notSet = await rig(kind.make(), { webSecret: null }).get(`${BUY_PATH}?item=pro_monthly`);
    expect(notSet.status).toBe(503);
    expect(await notSet.text()).toContain("Buying on the website is not set up yet");
    for (const r of [bad, off, notSet]) { expect(r.headers.get("location")).toBeNull(); expect(r.headers.get("content-type")).toMatch(/text\/html/); }
  });

  test("a new person: signed in as the app would, sent to Dodo's checkout for the same owner, and no sign in token is kept", async () => {
    const r = rig(kind.make());
    const { back } = await r.buyAll("pro_monthly");
    expect(back.status).toBe(303);
    expect(back.headers.get("location")).toBe("https://test.checkout.dodopayments.com/session/cks_1");
    expect(back.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(r.tokenCalls).toHaveLength(1);
    expect(Object.fromEntries(r.tokenCalls[0])).toMatchObject({ code: "c0de", client_id: WEB_ID, grant_type: "authorization_code", redirect_uri: `https://api.example${BUY_RETURN_PATH}` });
    const call = r.dodoCalls.find((c) => c.url.endsWith("/checkouts"))!;
    expect(call.body.product_cart).toEqual([{ product_id: "pdt_month", quantity: 1 }]);
    expect(call.body.customer).toEqual({ email: EMAIL });
    expect(call.body.metadata.companion_user_id).toBe(OWNER);
    expect(await verifiedOwner(call.body.metadata, OWNER_SECRET)).toBe(OWNER);
    expect(call.body.return_url).toBe("https://api.example/paid");
    // The token made for this sign in was stopped, and works for nothing now.
    expect(r.dropped).toHaveLength(1);
    expect(await r.store.userByTokenHash(r.dropped[0])).toBeNull();
    expect(r.events.some((e) => e.kind === "signin" && e.userId === OWNER && e.reason === "buy")).toBe(true);
    expect(r.events.some((e) => e.kind === "checkout" && e.userId === OWNER)).toBe(true);
    const logs = JSON.stringify(r.events);
    for (const s of [EMAIL, WEB_SECRET, "c0de", TEST_KEY]) expect(logs).not.toContain(s);
  });

  test("the app's sign in afterwards reaches the same account, and a plan bought on the website shows there", async () => {
    const r = rig(kind.make());
    await r.buyAll("pro_monthly");
    // The webhook would do this for the subscription the checkout made (its owner comes from the signed metadata).
    expect(await r.store.applySubscription(OWNER, "sub_web", { plan: "pro", status: "active", mode: "test" }, NOW)).toBe(true);
    expect((await r.store.billingOf(OWNER)).email).toBe(EMAIL);
    // Pro now: buying Pro again on the website is refused on a page, never a second subscription.
    const again = await r.buyAll("pro_yearly");
    expect(again.back.status).toBe(409);
    expect(await again.back.text()).toContain("You already have Pro");
    // ...and Pro to Max is a plan change on the same subscription.
    const max = await r.buyAll("max_monthly");
    expect(max.back.status).toBe(200);
    expect(await max.back.text()).toContain("Your plan is moving to Max");
    expect(r.dodoCalls.at(-1)!.url).toContain("/subscriptions/sub_web/change-plan");
  });

  test("Google's way back is refused without the cookie, with another state, after 10 minutes, or when the person cancels", async () => {
    const r = rig(kind.make());
    const p = await r.press();
    const pages = [
      await r.get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`),
      await r.get(`${BUY_RETURN_PATH}?state=someone-else&code=c0de`, p.cookie),
      await r.get(`${BUY_RETURN_PATH}?code=c0de`, p.cookie),
      await r.get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`, `${BUY_COOKIE}=${(await sealTrip({ state: p.state, verifier: "v".repeat(64), nonce: "n", item: "pro_monthly", at: NOW - BUY_COOKIE_TTL_MS - 1 }, OWNER_SECRET))}`),
      await r.get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`, `${BUY_COOKIE}=${(await sealTrip({ state: p.state, verifier: "v".repeat(64), nonce: "n", item: "pro_monthly", at: NOW }, "another-secret-0123456789abcdef0123456789"))}`),
    ];
    for (const page of pages) { expect(page.status).toBe(400); expect(await page.text()).toContain("press buy again"); }
    const cancelled = await r.get(`${BUY_RETURN_PATH}?state=${p.state}&error=access_denied`, p.cookie);
    expect(cancelled.status).toBe(200);
    expect(await cancelled.text()).toContain("Google sign in was cancelled");
    expect(r.tokenCalls.length + r.dodoCalls.length).toBe(0);
  });

  test("an ID token for another client, with an unverified email, or with another nonce, signs nobody in", async () => {
    for (const claims of [{ aud: "1234-test.apps.googleusercontent.com" }, { email_verified: false }]) {
      const r = rig(kind.make(), { claims });
      const { back } = await r.buyAll();
      expect(back.status).toBe(401);
      expect(r.dodoCalls).toHaveLength(0);
      expect(await r.store.billingOf(OWNER)).toMatchObject({ email: null });
    }
    // Another real nonce from this server (not the one this trip carried) is refused too.
    const r = rig(kind.make());
    const p = await r.press();
    r.setNonce(await makeNonce(OWNER_SECRET, NOW));
    const back = await r.get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`, p.cookie);
    expect(back.status).toBe(401);
    expect(r.dodoCalls).toHaveLength(0);
  });

  test("the same trip cannot be used twice: its nonce is spent by the first sign in", async () => {
    const r = rig(kind.make());
    const p = await r.press();
    expect((await r.get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`, p.cookie)).status).toBe(303);
    const twice = await r.get(`${BUY_RETURN_PATH}?state=${p.state}&code=c0de`, p.cookie);
    expect(twice.status).toBe(401);
    expect(r.dodoCalls.filter((c) => c.url.endsWith("/checkouts"))).toHaveLength(1);
  });

  test("Google refusing the code: a page, nothing signed in", async () => {
    const r = rig(kind.make(), { tokenStatus: 400 });
    const { back } = await r.buyAll();
    expect(back.status).toBe(502);
    expect(await back.text()).toContain("Google sign in did not work");
    expect(r.dodoCalls).toHaveLength(0);
  });
});

test("M140: the whole server serves /buy ahead of everything, and says not set up without the web client", async () => {
  const base = { STORE: new FakeNamespace(), METADATA_USER_ID_SECRET: OWNER_SECRET, PAYMENT_PROVIDER: "dodo", PAYMENTS_ON: "on", DODO_PRODUCTS: TABLE } as Env;
  const ctx = { waitUntil: () => {} };
  const notSet = await workerHandle(new Request("https://api.example/buy?item=pro_monthly"), base, ctx, () => NOW);
  expect(notSet.status).toBe(503);
  expect(await notSet.text()).toContain("Buying on the website is not set up yet");
  const on = await workerHandle(new Request("https://api.example/buy?item=pro_monthly"), { ...base, GOOGLE_WEB_CLIENT_ID: WEB_ID, GOOGLE_WEB_CLIENT_SECRET: WEB_SECRET } as Env, ctx, () => NOW);
  expect(on.status).toBe(303);
  expect(new URL(on.headers.get("location")!).searchParams.get("client_id")).toBe(WEB_ID);
  const off = await workerHandle(new Request("https://api.example/buy?item=pro_monthly"), { ...base, PAYMENTS_ON: undefined, GOOGLE_WEB_CLIENT_ID: WEB_ID, GOOGLE_WEB_CLIENT_SECRET: WEB_SECRET } as Env, ctx, () => NOW);
  expect(off.status).toBe(503);
  expect(await off.text()).toContain("Paying is not switched on yet");
  // The app's checkout is unchanged beside it.
  expect((await workerHandle(new Request(`https://api.example${CHECKOUT_PATH}`, { method: "POST" }), base, ctx, () => NOW)).status).toBe(401);
});
