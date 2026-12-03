// Buying on the website (M140). A buy button on getsquibby.com is a plain link here. The server signs the person in with
// Google itself, so the website never holds a sign in token, then opens the same Dodo checkout the app opens, for the same
// account: accounts are keyed by Google's `sub`, which is the same for every OAuth client of one person.
//
//   GET /buy?item=…   checks the item and the switches, then sends the browser to Google with a state value, a PKCE
//                     challenge and a server nonce. The state, the verifier, the nonce and the item ride in a signed, HttpOnly
//                     cookie for 10 minutes. Writes nothing.
//   GET /buy/google   Google's way back. The state must match the cookie. The code is traded for an ID token (with the web
//                     client's secret and the PKCE verifier), which must carry the web client as its audience, a verified email
//                     and the server's own unused nonce. The person is signed in exactly as the app does it (the account is
//                     made if new), that sign in token is stopped at once, and the purchase starts through the app's own code.
//                     Ends at Dodo's checkout, or on a small page saying what happened.
//
// Needs GOOGLE_WEB_CLIENT_ID and GOOGLE_WEB_CLIENT_SECRET. Without them /buy says buying on the website is not set up yet.
// Logs hold a kind, a reason and an owner id only. Never an email, a code, a token, a state or a nonce.
import { signInWithGoogle } from "./account-routes.ts";
import type { BillingRoutes } from "./billing-routes.ts";
import { isCheckoutItem, type CheckoutItem } from "./dodo.ts";
import type { GoogleCheck } from "./google.ts";
import { PRODUCT } from "./names.ts";
import { makeNonce } from "./nonce.ts";
import type { SafeEvent } from "./proxy.ts";
import { clientAddress } from "./ratelimit.ts";
import type { Store } from "./store.ts";
import { hashToken } from "./tokens.ts";
import { secretProblem } from "./userid.ts";

export const BUY_PATH = "/buy";
export const BUY_RETURN_PATH = "/buy/google";
export const BUY_COOKIE = "__Host-sq_buy";
/** How long the trip to Google may take. The nonce inside has its own 10 minutes too. */
export const BUY_COOKIE_TTL_MS = 10 * 60 * 1000;
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const LABEL = "squibby-buy-cookie-v1";
const MAX_COOKIE_CHARS = 1200;

export const BUY_NOT_SET_UP_WORDS = `Buying on the website is not set up yet. You can buy from inside ${PRODUCT}. Nothing was charged.`;
export const BUY_UNKNOWN_ITEM_WORDS = "That is not something you can buy here. Go back to the pricing page and pick again. Nothing was charged.";
export const BUY_EXPIRED_WORDS = "That sign in took too long or was started somewhere else. Go back to the pricing page and press buy again. Nothing was charged.";
export const BUY_CANCELLED_WORDS = "Google sign in was cancelled. Nothing was charged. You can close this tab or press buy again.";
export const BUY_GOOGLE_FAILED_WORDS = "Google sign in did not work. Go back to the pricing page and press buy again. Nothing was charged.";
export const BUY_BUSY_WORDS = "Too many tries from here. Wait a minute, then press buy again. Nothing was charged.";
export const BUY_CHANGED_WORDS = `Your plan is moving to Max. Open ${PRODUCT} and it shows there in a moment. You can close this tab.`;

export type BuyDeps = {
  store: Store;
  now: () => number;
  log: (e: SafeEvent) => void;
  /** METADATA_USER_ID_SECRET: signs the cookie (under its own label) and the nonce. */
  userIdSecret?: string;
  /** GOOGLE_WEB_CLIENT_ID and GOOGLE_WEB_CLIENT_SECRET: the website's own Google client. */
  webClientId?: string;
  webClientSecret?: string;
  /** Checks an ID token against the web client id (createGoogleVerifier). */
  googleCheck?: (idToken: unknown) => Promise<GoogleCheck>;
  /** The app's purchase code (createBillingRoutes(...).purchase). */
  purchase: BillingRoutes["purchase"];
  /** True while paying is on (PAYMENTS_ON and PAYMENT_PROVIDER dodo), so a press never starts a sign in for nothing. */
  paymentsOn: () => boolean;
  /** True while this address may try again (the sign in limiter). Missing: no limit. */
  limit?: (address: string) => boolean;
  fetch?: typeof fetch;
  tokenUrl?: string;
  authUrl?: string;
  waitUntil?: (p: Promise<unknown>) => void;
};

const enc = new TextEncoder();
const b64url = (b: Uint8Array): string => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const random = (n: number) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s: string) => b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));

const keys = new Map<string, Promise<CryptoKey>>();
function cookieKey(secret: string): Promise<CryptoKey> {
  let k = keys.get(secret);
  if (!k) {
    k = (async () => {
      const base = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const derived = new Uint8Array(await crypto.subtle.sign("HMAC", base, enc.encode(LABEL)));
      return crypto.subtle.importKey("raw", derived, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    })();
    keys.set(secret, k);
  }
  return k;
}
const mac = async (secret: string, body: string) => b64url(new Uint8Array(await crypto.subtle.sign("HMAC", await cookieKey(secret), enc.encode(body))));
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

type Trip = { state: string; verifier: string; nonce: string; item: CheckoutItem; at: number };

/** The cookie's value: the trip as base64url JSON, a dot, and its HMAC. */
export async function sealTrip(t: Trip, secret: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(t)));
  return `${body}.${await mac(secret, body)}`;
}
/** The trip, when the cookie is one this server made in the last 10 minutes. */
export async function openTrip(value: string | null, secret: string, now: number): Promise<Trip | null> {
  if (!value || value.length > MAX_COOKIE_CHARS) return null;
  const [body, sig, extra] = value.split(".");
  if (!body || !sig || extra !== undefined || !sameText(sig, await mac(secret, body))) return null;
  let t: Partial<Trip>;
  try { t = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as Partial<Trip>; } catch { return null; }
  if (typeof t.state !== "string" || typeof t.verifier !== "string" || typeof t.nonce !== "string" || !isCheckoutItem(t.item) || typeof t.at !== "number") return null;
  if (t.at > now + 60_000 || now - t.at > BUY_COOKIE_TTL_MS) return null;
  return t as Trip;
}

function cookieFrom(req: Request): string | null {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === BUY_COOKIE) return v.join("=");
  }
  return null;
}
const setCookie = (value: string) => `${BUY_COOKIE}=${value}; Max-Age=${BUY_COOKIE_TTL_MS / 1000}; Path=/; Secure; HttpOnly; SameSite=Lax`;
const clearCookie = `${BUY_COOKIE}=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Lax`;

const pageHeaders = { "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex", "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** The small page the person sees when the trip ends anywhere but Dodo. The cookie goes with it. */
export function buyPage(title: string, line: string, status = 200): Response {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:17px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#0b0b0c;color:#f2f2f3}main{max-width:28rem;padding:2rem 1rem;text-align:center}h1{font-size:1.4rem;margin:0 0 .5rem}p{margin:0;color:#b9b9be}</style>
</head><body><main><h1>${escape(title)}</h1><p>${escape(line)}</p></main></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "set-cookie": clearCookie, ...pageHeaders } });
}
const redirect = (to: string, cookie: string) => new Response(null, { status: 303, headers: { location: to, "set-cookie": cookie, ...pageHeaders } });

/** The website's buy routes. Answers null for any other request. */
export function createBuyRoutes(d: BuyDeps): (req: Request, url: URL) => Promise<Response | null> {
  const no = (reason: string, title: string, line: string, status: number, userId?: string) => {
    d.log({ kind: "refused", reason, status, ...(userId ? { userId } : {}) });
    return buyPage(title, line, status);
  };
  const ready = () => {
    const secret = secretProblem(d.userIdSecret) ? null : (d.userIdSecret as string);
    return secret && d.webClientId && d.webClientSecret && d.googleCheck ? { secret, clientId: d.webClientId, clientSecret: d.webClientSecret, check: d.googleCheck } : null;
  };
  const redirectUri = (url: URL) => `${url.origin}${BUY_RETURN_PATH}`;

  async function start(req: Request, url: URL): Promise<Response> {
    const item = url.searchParams.get("item");
    if (!isCheckoutItem(item)) return no("buy_bad_item", "Nothing to buy", BUY_UNKNOWN_ITEM_WORDS, 400);
    if (!d.paymentsOn()) return no("payments_off", "Paying is not open yet", "Paying is not switched on yet. Nothing was charged.", 503);
    const r = ready();
    if (!r) return no("buy_not_set_up", "Not set up yet", BUY_NOT_SET_UP_WORDS, 503);
    if (d.limit && !d.limit(clientAddress(req))) return no("buy_rate_limit", "Wait a minute", BUY_BUSY_WORDS, 429);
    const now = d.now();
    const trip: Trip = { state: random(24), verifier: random(48), nonce: await makeNonce(r.secret, now), item, at: now };
    const google = new URL(d.authUrl ?? GOOGLE_AUTH_URL);
    for (const [k, v] of Object.entries({
      client_id: r.clientId, redirect_uri: redirectUri(url), response_type: "code", scope: "openid email",
      state: trip.state, nonce: trip.nonce, code_challenge: await sha256(trip.verifier), code_challenge_method: "S256", prompt: "select_account",
    })) google.searchParams.set(k, v);
    return redirect(google.href, setCookie(await sealTrip(trip, r.secret)));
  }

  /** Google's code for an ID token. Null when Google says no or cannot be reached. */
  async function idTokenFor(code: string, verifier: string, r: { clientId: string; clientSecret: string }, url: URL): Promise<string | null> {
    try {
      const res = await (d.fetch ?? fetch)(d.tokenUrl ?? GOOGLE_TOKEN_URL, {
        method: "POST", redirect: "manual",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: r.clientId, client_secret: r.clientSecret, redirect_uri: redirectUri(url), grant_type: "authorization_code", code_verifier: verifier }).toString(),
      });
      if (!res.ok) { await res.body?.cancel().catch(() => {}); return null; }
      const body = await res.json() as { id_token?: unknown };
      return typeof body?.id_token === "string" ? body.id_token : null;
    } catch { return null; }
  }

  async function back(req: Request, url: URL): Promise<Response> {
    const r = ready();
    if (!r) return no("buy_not_set_up", "Not set up yet", BUY_NOT_SET_UP_WORDS, 503);
    if (d.limit && !d.limit(clientAddress(req))) return no("buy_rate_limit", "Wait a minute", BUY_BUSY_WORDS, 429);
    const trip = await openTrip(cookieFrom(req), r.secret, d.now());
    const state = url.searchParams.get("state") ?? "";
    if (!trip || !state || !sameText(state, trip.state)) return no("buy_bad_state", "Start again", BUY_EXPIRED_WORDS, 400);
    if (url.searchParams.get("error")) return no("buy_google_cancelled", "Nothing was charged", BUY_CANCELLED_WORDS, 200);
    const code = url.searchParams.get("code");
    if (!code || code.length > 2048) return no("buy_no_code", "Sign in did not work", BUY_GOOGLE_FAILED_WORDS, 400);
    const idToken = await idTokenFor(code, trip.verifier, r, url);
    if (!idToken) return no("buy_code_refused", "Sign in did not work", BUY_GOOGLE_FAILED_WORDS, 502);
    // The ID token's nonce must be the one this trip carried, as well as one this server made and never used.
    const check = async (t: unknown): Promise<GoogleCheck> => {
      const c = await r.check(t);
      return c.ok && c.identity.nonce !== trip.nonce ? { ok: false, reason: "bad_signature" } : c;
    };
    const signed = await signInWithGoogle(d, check, idToken, r.secret, "buy");
    if (!signed.ok) {
      const status = signed.res.status;
      const line = status === 403 ? `Your ${PRODUCT} account is paused, so nothing can be bought. If you think this is a mistake, you can appeal: see the acceptable use page.` : BUY_GOOGLE_FAILED_WORDS;
      return buyPage(status === 403 ? "Account paused" : "Sign in did not work", line, status);
    }
    // The website never keeps a sign in: the account is read once, and the token made for it stops here.
    const hash = await hashToken(signed.token);
    const acct = await d.store.account(hash, d.now());
    const stop = d.store.dropToken(hash);
    d.waitUntil?.(stop.catch(() => {}));
    await stop;
    if (!acct) return no("buy_no_account", "Sign in did not work", BUY_GOOGLE_FAILED_WORDS, 502);
    const res = await d.purchase(acct.user, trip.item, url.origin);
    let body: { url?: unknown; changed?: unknown; error?: { message?: unknown } } = {};
    try { body = await res.json() as typeof body; } catch { body = {}; }
    if (res.ok && typeof body.url === "string") return redirect(body.url, clearCookie);
    if (res.ok && body.changed === true) return buyPage("Moving to Max", BUY_CHANGED_WORDS);
    const message = typeof body.error?.message === "string" ? body.error.message : "That could not be bought just now. Nothing was charged.";
    return buyPage("Nothing was charged", message, res.status);
  }

  return async (req, url) => {
    if (req.method !== "GET") return null;
    if (url.pathname === BUY_PATH) return start(req, url);
    if (url.pathname === BUY_RETURN_PATH) return back(req, url);
    return null;
  };
}
