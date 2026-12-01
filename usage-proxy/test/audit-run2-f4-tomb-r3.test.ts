// Security audit run 2, finding 4, tombstone round, fix round 3 (20 Nov 2026). Two holes the second re-attack found:
//  1. In memory store: MemoryStore.finish checked the tombstone, then awaited end() and unhold(), then booked the record. A
//     delete ran whole in one of those waits, and the record and its spend landed on the deleted owner. finish now checks once
//     and does every write after it with no await in between, as the durable store's owner.finish does in one call.
//  2. Durable store: the wipe took each subscription's newest event time with it. Once a fresh sign in brought the account
//     back, an older Dodo event for a subscription cancelled before the delete was no longer stale, and gave Pro nobody pays
//     for. The tombstone now keeps each subscription's newest time (only the times, by subscription id), and owner.applySub
//     and owner.lastAt read it too. The in memory store mirrors it.
import { expect, test } from "bun:test";
import { DurableDodoLedger, DurableLinkBook, DurableStore, OWNER } from "../src/store-do.ts";
import { MemoryStore, type Store } from "../src/store.ts";
import { createDodoWebhook, MemoryDodoLedger, MemoryLinkBook, signDodoForTest } from "../src/dodo.ts";
import { storeHooks } from "../src/billing-routes.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { FakeNamespace } from "./fake-do.ts";
import { withOwnerSig } from "./owner-sig-fixture.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0), HOUR = 3_600_000, DAY = 24 * HOUR;
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const WH_SECRET = "whsec_" + Buffer.from("test-webhook-secret-0123456789").toString("base64");
const OWNER_ID = "google:109876543210", OTHER = "google:555";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
const iso = (ms: number) => new Date(ms).toISOString();
let seq = 0;
async function nonceAt(at: number) { const n = await checkNonce(await makeNonce(SECRET, at + (seq++)), SECRET, at); if (!n.ok) throw new Error("nonce"); return n; }
async function signedIn(s: Store, id: string, at = NOW) {
  const t = await newToken(), n = await nonceAt(at), key = await deletedKey(id, SECRET);
  expect(await s.signIn(t.hash, { id, plan: "free", status: "active" }, { email: `${id}@x`, nonceId: n.id, nonceUntil: n.until, now: at, deletedKey: key })).toBe(true);
  return { t, key };
}
const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, web_search_requests: 0 };
const tick = () => new Promise((r) => setImmediate(r));

// 1. The in memory finish.
test("F4 tomb r3 (memory): a delete retried while a request finishes never leaves its record on the deleted owner", async () => {
  for (let run = 0; run < 20; run++) {
    const s = new MemoryStore();
    const other = await signedIn(s, OTHER);   // an earlier delete: the tombstone set is not empty, so the check really waits
    expect((await s.deleteAccount(OTHER, { key: other.key, now: NOW, hash: other.t.hash })).ok).toBe(true);
    const { t, key } = await signedIn(s, OWNER_ID);
    expect(await s.start(OWNER_ID, { max: 2, usd: 0.5, now: NOW, limits: null, id: "req1", hash: t.hash })).toEqual({ ok: true });
    let finished = false;
    const fin = s.finish(OWNER_ID, { id: "req1", now: NOW, record: { userId: OWNER_ID, model: "m", usd: 0.25, at: NOW, complete: true, usage } }).then(() => { finished = true; });
    for (let i = 0; i < run; i++) await tick();
    let del: unknown = null;
    for (;;) { const r = await s.deleteAccount(OWNER_ID, { key, now: NOW, hash: t.hash }); if (r.ok) { del = r; break; } if (finished) break; }
    await fin;
    if (!del) del = await s.deleteAccount(OWNER_ID, { key, now: NOW, hash: t.hash });
    expect(del).toEqual({ ok: true, leftovers: 0 });
    expect(JSON.stringify(s.dump())).not.toContain(OWNER_ID);   // read before anything could clear it
  }
});

test("F4 tomb r3 (memory): finish waits only once, then lets go and books in the same step", async () => {
  const s = new MemoryStore();
  const other = await signedIn(s, OTHER);
  expect((await s.deleteAccount(OTHER, { key: other.key, now: NOW, hash: other.t.hash })).ok).toBe(true);
  const { t, key } = await signedIn(s, OWNER_ID);
  expect((await s.start(OWNER_ID, { max: 3, usd: 0.5, now: NOW, limits: null, id: "req1", hash: t.hash })).ok).toBe(true);
  // Hold every SHA-256 digest until it is let go. finish makes exactly one; once it is let go nothing else in finish waits.
  const subtle = crypto.subtle, real = subtle.digest.bind(subtle), gates: (() => void)[] = [];
  (subtle as { digest: unknown }).digest = async (alg: AlgorithmIdentifier, data: BufferSource) => { await new Promise<void>((r) => gates.push(r)); return real(alg, data); };
  try {
    let done = false;
    const fin = s.finish(OWNER_ID, { id: "req1", now: NOW + 1, record: { userId: OWNER_ID, model: "m", usd: 0.4, at: NOW + 1, complete: true, usage } }).then(() => { done = true; });
    while (!gates.length) await tick();
    const del = s.deleteAccount(OWNER_ID, { key, now: NOW + 1, hash: t.hash });   // the person presses delete
    while (gates.length < 2) await tick();
    gates.shift()!();   // finish's check
    for (let i = 0; i < 10 && !done; i++) await tick();
    expect(done).toBe(true);
    expect(gates.length).toBe(1);   // only the delete still waits
    gates.shift()!();
    // The request ended before the delete, so the delete runs whole and its line counts the record.
    expect(await del).toEqual({ ok: true, leftovers: 0 });
    await fin;
  } finally { (subtle as { digest: unknown }).digest = real; }
  const d = s.dump();
  expect(JSON.stringify(d)).not.toContain(OWNER_ID);
  const line = d.deleted.find(([k]) => k === key)?.[1];
  expect(line?.monthUsd).toBeCloseTo(0.4);
});

test("F4 tomb r3 (memory): the deleted line counts money still held, as the durable line counts holds", async () => {
  const s = new MemoryStore();
  const { t, key } = await signedIn(s, OWNER_ID);
  expect(await s.hold(OWNER_ID, 0.3, NOW, { day: 10, month: 10 } as never)).toBe(true);
  expect((await s.deleteAccount(OWNER_ID, { key, now: NOW, hash: t.hash })).ok).toBe(true);
  const line = s.dump().deleted.find(([k]) => k === key)?.[1];
  expect(line?.dayUsd).toBeCloseTo(0.3);
  expect(line?.monthUsd).toBeCloseTo(0.3);
});

// 2. A subscription's newest event time outlives the delete.
const subEvent = (type: string, status: string, when: number, subId = "sub_1") => ({ business_id: "bus_1", type, timestamp: iso(when),
  data: { payload_type: "Subscription", subscription_id: subId, product_id: "pdt_month", status, customer: { customer_id: "cus_1", email: "v@example.com" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(when + 30 * DAY) } });

for (const kind of ["durable", "memory"] as const) for (const deletes of [0, 1, 2]) {
  test(`F4 tomb r3 (${kind}): an older subscription event after ${deletes} delete(s) and a fresh sign in stays stale`, async () => {
    const fake = new FakeNamespace(), mem = new MemoryStore(), memLedger = new MemoryDodoLedger(() => NOW), memLinks = new MemoryLinkBook();
    const store = (at: number): Store => kind === "durable" ? new DurableStore(fake, () => at) : mem;
    const key = await deletedKey(OWNER_ID, SECRET);
    const deliver = async (id: string, ev: Record<string, unknown>, when: number) => {
      const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
        ledger: kind === "durable" ? new DurableDodoLedger(fake, () => when) : memLedger, links: kind === "durable" ? new DurableLinkBook(fake) : memLinks,
        ...storeHooks(store(when), () => SECRET), now: () => when });
      const body = JSON.stringify(await withOwnerSig(ev, SECRET));
      const res = await hook(new Request("https://x/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(when / 1000)), body }));
      return (JSON.parse(await res.text()) as { outcome: string }).outcome;
    };
    let { t } = await signedIn(store(NOW), OWNER_ID, NOW);
    // Pro bought, then cancelled. The subscription.renewed sent between them (+2h) is delivered late.
    expect(await deliver("msg_a", subEvent("subscription.active", "active", NOW + HOUR), NOW + HOUR)).toBe("applied");
    expect(await deliver("msg_c", subEvent("subscription.cancelled", "cancelled", NOW + 3 * HOUR), NOW + 3 * HOUR)).toBe("applied");
    expect(await store(NOW).planOfOwner!(OWNER_ID)).toBe("free");
    for (let i = 0; i < deletes; i++) {
      const at = NOW + (4 + 2 * i) * HOUR;
      expect((await store(at).deleteAccount(OWNER_ID, { key, now: at, hash: t.hash })).ok).toBe(true);
      if (kind === "durable") expect([...fake.storageOf(OWNER(OWNER_ID))!.data.keys()]).toEqual(["tomb"]);   // still only the tombstone
      ({ t } = await signedIn(store(at + HOUR), OWNER_ID, at + HOUR));
    }
    const late = await deliver("msg_r", subEvent("subscription.renewed", "active", NOW + 2 * HOUR), NOW + 20 * HOUR);
    expect(late).toBe("stale");
    expect(await store(NOW + 20 * HOUR).planOfOwner!(OWNER_ID)).toBe("free");
    expect((await store(NOW + 21 * HOUR).deleteAccount(OWNER_ID, { key, now: NOW + 21 * HOUR, hash: t.hash })).ok).toBe(true);
    // A newer event for that subscription still counts: after the account is back, it applies.
    if (deletes > 0) {
      ({ t } = await signedIn(store(NOW + 22 * HOUR), OWNER_ID, NOW + 22 * HOUR));
      expect(await deliver("msg_n", subEvent("subscription.active", "active", NOW + 22 * HOUR), NOW + 23 * HOUR)).toBe("applied");
      expect(await store(NOW + 23 * HOUR).planOfOwner!(OWNER_ID)).toBe("pro");
    }
  });
}

test("F4 tomb r3 (durable): the tombstone keeps subscription times only, no name, email or customer", async () => {
  const fake = new FakeNamespace(), s = new DurableStore(fake, () => NOW), key = await deletedKey(OWNER_ID, SECRET);
  const { t } = await signedIn(s, OWNER_ID);
  expect(await s.applySubscription(OWNER_ID, "sub_9", { plan: { plan: "pro", status: "active" }, status: "cancelled", customerId: "cus_9" } as never, NOW + 5)).toBe(true);
  expect((await s.deleteAccount(OWNER_ID, { key, now: NOW + 10, hash: t.hash })).ok).toBe(true);
  const obj = fake.storageOf(OWNER(OWNER_ID))!;
  expect([...obj.data.keys()]).toEqual(["tomb"]);
  const tomb = JSON.stringify(obj.data.get("tomb"));
  expect(tomb).not.toContain("cus_9");
  expect(tomb).not.toContain("@");
  expect(tomb).not.toContain(OWNER_ID);
  // Fix round 4: the plan time too (events with no subscription id are ordered by it), still only a time.
  expect(obj.data.get("tomb")).toEqual({ at: NOW + 10, subs: [["sub_9", NOW + 5]], planAt: NOW + 5 });
});
