// Security audit run 2, finding 4, tombstone round, fix round 3 (20 Nov 2026): the random ordering fuzz for the in memory
// store. Its only waits are the SHA-256 digests (tombTag), so every digest is held until the scheduler lets one go, at
// random, the way f4-final-fuzz.ts holds Durable Object calls. Moves:
//   E  the request started before the race ends (finish, with a record of $0.25)
//   Q  a new request starts and ends (start, then finish with a record)
//   H  money held and let go (hold $0.2, then unhold)
//   D  a delete
//   F  a fresh sign in
//   O  a sign out (the first token dropped)
//   U  the operator's suspend (runOperator --owner ... --apply)
//   S  a signed subscription.active for sub_1: money that charges again
//   L  a signed subscription.expired for sub_3, 75 days later (past the deleted line's until)
//   A  a signed subscription.active for sub_2, 75 days later
// The invariant: after a finished delete nobody came back from, the store keeps nothing under the owner's Google id or email,
// the owner counts as deleted for good, and paid money is on the person who is here or a refund line.
// Shared by the quick suite test and the full .slow run (SHAPES picks shapes, comma separated).
import { expect, test } from "bun:test";
import { MemoryStore } from "../src/store.ts";
import { createDodoWebhook, MemoryDodoLedger, MemoryLinkBook, signDodoForTest } from "../src/dodo.ts";
import { storeHooks } from "../src/billing-routes.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { runOperator } from "../src/operator.ts";
import { withOwnerSig } from "./owner-sig-fixture.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0), DAY = 86_400_000, LATE = NOW + 75 * DAY;
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const WH_SECRET = "whsec_" + Buffer.from("test-webhook-secret-0123456789").toString("base64");
const OWNER_ID = "google:109876543210", OTHER = "google:555";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
const LIMITS = { day: 100, month: 100 } as never;
export const SHAPES = (process.env.SHAPES ?? "ED,DE,EDF,QD,DQ,QQD,HD,DH,EDQ,FED,OED,EOD,SED,ESD,SDE,UED,EDU,DLA,EDA,AED,EQDFO,SEDUA,QHDFL,EFDOD").split(",");
let seq = 0;
async function nonceIds() { const n = await checkNonce(await makeNonce(SECRET, NOW + (seq++ % 1000)), SECRET, NOW); if (!n.ok) throw new Error("nonce"); return n; }
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, web_search_requests: 0 };
const rec = (at: number) => ({ userId: OWNER_ID, model: "m", usd: 0.25, at, complete: true, usage });
const tick = () => new Promise((r) => setImmediate(r));

const lateSub = (type: string, status: string, subId: string, when: number) => ({ business_id: "bus_1", type, timestamp: new Date(when - 100).toISOString(),
  data: { payload_type: "Subscription", subscription_id: subId, product_id: "pdt_month", status, customer: { customer_id: "cus_1", email: "a@x" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: new Date(when + 30 * DAY).toISOString() } });

export async function scenario(seed: number, shape: string) {
  const s = new MemoryStore(), key = await deletedKey(OWNER_ID, SECRET), otherKey = await deletedKey(OTHER, SECRET);
  // Someone else deleted their account earlier, so the tombstone set is not empty and every check really waits.
  const t0 = await newToken(), n0 = await nonceIds();
  expect(await s.signIn(t0.hash, { id: OTHER, plan: "free", status: "active" }, { email: "o@x", nonceId: n0.id, nonceUntil: n0.until, now: NOW, deletedKey: otherKey })).toBe(true);
  expect((await s.deleteAccount(OTHER, { key: otherKey, now: NOW, hash: t0.hash })).ok).toBe(true);
  const t1 = await newToken(), n1 = await nonceIds();
  expect(await s.signIn(t1.hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  expect(await s.start(OWNER_ID, { max: 5, usd: 0.5, now: NOW, limits: null, id: "req0", hash: t1.hash })).toEqual({ ok: true });
  // Everything a move needs that would make a digest, made before the scheduler holds digests.
  const fresh = await Promise.all([...shape].map(async () => ({ t: await newToken(), n: await nonceIds() })));
  const ledger = new MemoryDodoLedger(() => NOW), links = new MemoryLinkBook();
  const hookAt = (when: number) => createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
    ledger, links, ...storeHooks(s, () => SECRET), now: () => when });
  const signed = async (id: string, ev: Record<string, unknown>, when: number) => {
    const body = JSON.stringify(await withOwnerSig(ev, SECRET));
    return { when, body, headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(when / 1000)) };
  };
  const events = { S: await signed("msg_s", lateSub("subscription.active", "active", "sub_1", NOW), NOW),
    L: await signed("msg_l", lateSub("subscription.expired", "expired", "sub_3", LATE), LATE),
    A: await signed("msg_a", lateSub("subscription.active", "active", "sub_2", LATE), LATE) };
  const deliver = async (e: { when: number; body: string; headers: HeadersInit }) => {
    const res = await hookAt(e.when)(new Request("https://api.example/webhooks/dodo", { method: "POST", headers: e.headers, body: e.body }));
    return `${res.status} ${await res.text()}`;
  };

  const rand = rng(seed), subtle = crypto.subtle, real = subtle.digest.bind(subtle), gates: (() => void)[] = [];
  (subtle as { digest: unknown }).digest = async (alg: AlgorithmIdentifier, data: BufferSource) => { await new Promise<void>((r) => gates.push(r)); return real(alg, data); };
  const ps: Promise<unknown>[] = [];
  try {
    [...shape].forEach((c, i) => {
      const f = fresh[i]!;
      if (c === "E") ps.push(s.finish(OWNER_ID, { id: "req0", now: NOW, record: rec(NOW) }));
      if (c === "Q") ps.push((async () => { const id = `req${i + 1}`; const r = await s.start(OWNER_ID, { max: 5, usd: 0.3, now: NOW, limits: LIMITS, id, hash: t1.hash }); if (r.ok) await s.finish(OWNER_ID, { id, now: NOW, record: rec(NOW + i) }); return r; })());
      if (c === "H") ps.push((async () => { const ok = await s.hold(OWNER_ID, 0.2, NOW, LIMITS); if (ok) await s.unhold(OWNER_ID, 0.2); return ok; })());
      if (c === "D") ps.push(s.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash }));
      if (c === "F") ps.push(s.signIn(f.t.hash, FREE, { email: "b@x", nonceId: f.n.id, nonceUntil: f.n.until, now: NOW, deletedKey: key }));
      if (c === "O") ps.push(s.dropToken(t1.hash));
      if (c === "U") ps.push(runOperator(["--owner", OWNER_ID, "--apply", "--case", "C1"], { METADATA_USER_ID_SECRET: SECRET }, s, () => NOW).then((r) => r.lines.join(" ")));
      if (c === "S" || c === "L" || c === "A") ps.push(deliver(events[c]));
    });
    let done = 0; ps.forEach((p) => p.then(() => done++, () => done++));
    while (done < ps.length) {
      for (let i = 0; i < 5; i++) await tick();
      if (gates.length) gates.splice(Math.floor(rand() * gates.length), 1)[0]!();
    }
  } finally { (subtle as { digest: unknown }).digest = real; }
  const results = await Promise.allSettled(ps);

  // Read straight from the dump: isDeletedOwner clears an owner it finds deleted, which would hide what was left.
  const d = s.dump(), dump = JSON.stringify(d);
  const present = d.emails.some(([o]) => o === OWNER_ID) || d.users.some(([, u]) => u.id === OWNER_ID);
  const refunds = (await s.refundsNeeded()).map((r) => r.id);
  const billing = JSON.stringify(await s.billingOf(OWNER_ID));
  const problems: string[] = [];
  const deletedOk = results.some((x, j) => shape[j] === "D" && x.status === "fulfilled" && JSON.stringify(x.value).includes('"ok":true'));
  if (!present && dump.includes(OWNER_ID)) problems.push(`Google id still kept: ${dump.slice(Math.max(0, dump.indexOf(OWNER_ID) - 160), dump.indexOf(OWNER_ID) + 60)}`);
  if (!present && (dump.includes('"a@x"') || dump.includes('"b@x"'))) problems.push("email kept");
  if (deletedOk && !present) {
    if (!(await s.isDeletedOwner(OWNER_ID, key, LATE + 400 * DAY))) problems.push("not deleted 475 days later");
    if (!(await s.listOwnerIds()).every((o) => o !== OWNER_ID)) problems.push("deleted owner still listed");
  }
  if (!present && (await s.suspensions()).some((l) => l.ownerId === OWNER_ID)) problems.push("suspension log names the deleted owner");
  // Money is never lost: what was paid is on the person who is here, or a refund line for the operator.
  if (shape.includes("S") && !(present && billing.includes("sub_1")) && !refunds.includes("sub_1")) problems.push("subscription neither kept nor flagged for a refund");
  if (shape.includes("A") && !(present && billing.includes("sub_2")) && !refunds.includes("sub_2")) problems.push("late subscription neither kept nor flagged for a refund");
  // Spend is never lost either: booked on the person who is here, or counted in the deleted line (until the line goes at its
  // `until`, which a move 75 days later passes, so those shapes skip this check).
  const booked = d.records.filter((r) => r.userId === OWNER_ID).length;
  const line = d.deleted.find(([k]) => k === key)?.[1];
  if (shape.includes("E") && !/[LA]/.test(shape) && results[shape.indexOf("E")]?.status === "fulfilled" && !booked && !(line && line.monthUsd >= 0.25 - 1e-9)) problems.push("the finished request's spend was lost");
  return { problems, results: results.map((r) => r.status === "fulfilled" ? JSON.stringify(r.value) : "err:" + (r.reason as Error).message) };
}

/** One test per shape, `seeds` random orderings each. */
export function fuzzShapes(seeds: number, label: string) {
  for (const shape of SHAPES) {
    test(`F4 memory ${label}: ${shape}, ${seeds} orderings`, async () => {
      const bad: string[] = [];
      for (let seed = 1; seed <= seeds; seed++) {
        const r = await scenario(seed * 7919 + shape.length, shape);
        if (r.problems.length) bad.push(`seed ${seed}: ${r.problems.join("; ")} results=${r.results.join(",")}`);
      }
      expect(bad.slice(0, 3)).toEqual([]);
    }, 600_000);
  }
}
