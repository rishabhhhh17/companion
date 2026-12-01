// Security audit run 2, finding 4, tombstone round (20 Nov 2026). Patching each race one at a time failed four rounds: every
// path that checked "is this owner deleted?" and then wrote in a separate step could lose to a delete, and the deleted line the
// check read goes at its `until`, so a late Dodo event weeks later wrote a paid plan back onto the wiped owner.
//
// The design: a Durable Object runs one call at a time, so a check and a write in the same owner call are one step. A finished
// delete leaves a tombstone in the owner object itself ("tomb", written in the same call as the wipe, never removed). Every
// call that writes to an owner refuses, writing nothing, while the tombstone is there and nobody is signed in. The in memory
// store does the same with a tombstoned set. Callers take a refusal as final: the webhook answers "ignored" and keeps a refund
// line for a charging subscription, the operator's suspend says the account was deleted.
//
// A fresh sign in (a new Google ID token) still brings a deleted account back: that is the product (deleted.ts, M116 section 8,
// and test/audit-run2-f4-final-suspend.test.ts). The tombstone stays, so the moment that person is gone again (a sign in
// refused after it was written) the owner counts as deleted again.
import { expect, test } from "bun:test";
import { MemoryStore, type Store } from "../src/store.ts";
import { DurableDodoLedger, DurableLinkBook, DurableStore, OWNER, type NamespaceLike } from "../src/store-do.ts";
import { createDodoWebhook, MemoryDodoLedger, MemoryLinkBook, signDodoForTest, type DodoLedger, type LinkBook } from "../src/dodo.ts";
import { storeHooks } from "../src/billing-routes.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { runOperator } from "../src/operator.ts";
import { FakeNamespace } from "./fake-do.ts";
import { withOwnerSig } from "./owner-sig-fixture.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0), DAY = 86_400_000;
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const WH_SECRET = "whsec_" + Buffer.from("test-webhook-secret-0123456789").toString("base64");
const OWNER_ID = "google:109876543210";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
const iso = (ms: number) => new Date(ms).toISOString();
let seq = 0;
async function nonceAt(at: number) { const n = await checkNonce(await makeNonce(SECRET, at + (seq++)), SECRET, at); if (!n.ok) throw new Error("nonce"); return n; }

type Kit = { kind: "memory" | "durable"; store: Store; fake: FakeNamespace; ledger: DodoLedger; links: LinkBook; at: (ms: number) => Store };
function kit(kind: "memory" | "durable"): Kit {
  const fake = new FakeNamespace();
  if (kind === "memory") {
    const store = new MemoryStore(), ledger = new MemoryDodoLedger(), links = new MemoryLinkBook();
    return { kind, store, fake, ledger, links, at: () => store };
  }
  return { kind, store: new DurableStore(fake, () => NOW), fake, ledger: new DurableDodoLedger(fake, () => NOW), links: new DurableLinkBook(fake), at: (ms) => new DurableStore(fake, () => ms) };
}
/** What the owner object holds, read straight from storage (durable), or null for the in memory store. */
const ownerKeys = (k: Kit) => (k.kind === "durable" ? [...(k.fake.storageOf(OWNER(OWNER_ID))?.data.keys() ?? [])].sort() : null);

async function signedInThenDeleted(k: Kit) {
  const key = await deletedKey(OWNER_ID, SECRET), t1 = await newToken(), n1 = await nonceAt(NOW);
  expect(await k.store.signIn(t1.hash, FREE, { email: "victim@example.com", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  expect(await k.store.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash })).toEqual({ ok: true, leftovers: 0 });
  return { key, t1 };
}

function hookFor(k: Kit, when: number, ns?: NamespaceLike) {
  const store = ns ? new DurableStore(ns, () => when) : k.at(when);
  const ledger = ns ? new DurableDodoLedger(ns, () => when) : k.ledger, links = ns ? new DurableLinkBook(ns) : k.links;
  const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
    ledger, links, ...storeHooks(store, () => SECRET), now: () => when });
  return async (id: string, ev: Record<string, unknown>) => {
    const body = JSON.stringify(await withOwnerSig(ev, SECRET));
    const res = await hook(new Request("https://api.example/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(when / 1000)), body }));
    return { status: res.status, outcome: (JSON.parse(await res.text()) as { outcome: string }).outcome };
  };
}
const subEvent = (type: string, status: string, when: number, subId = "sub_1") => ({ business_id: "bus_1", type, timestamp: iso(when),
  data: { payload_type: "Subscription", subscription_id: subId, product_id: "pdt_month", status, customer: { customer_id: "cus_1", email: "victim@example.com" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(when + 30 * DAY) } });
const payEvent = (when: number) => ({ business_id: "bus_1", type: "payment.succeeded", timestamp: iso(when),
  data: { payload_type: "Payment", payment_id: "pay_1", product_cart: [{ product_id: "pdt_report" }], customer: { customer_id: "cus_2", email: "victim@example.com" },
    metadata: { companion_user_id: OWNER_ID } } });

/** The invariant after a finished delete that nobody came back from: only the tombstone, not listed, deleted at any time. */
async function stillDeleted(k: Kit, key: string) {
  if (k.kind === "durable") expect(ownerKeys(k)).toEqual(["tomb"]);
  expect(await k.store.listOwnerIds()).not.toContain(OWNER_ID);
  for (const when of [NOW, NOW + 45 * DAY, NOW + 400 * DAY]) expect(await k.store.isDeletedOwner(OWNER_ID, key, when)).toBe(true);
  const b = await k.store.billingOf(OWNER_ID);
  expect({ email: b.email, customerId: b.customerId, subs: b.subs, reports: b.reports }).toEqual({ email: null, customerId: null, subs: [], reports: [] });
  expect(await k.store.planOfOwner!(OWNER_ID)).toBe(null);
  expect(await k.store.isSuspended(OWNER_ID)).toBe(false);
}

for (const kind of ["memory", "durable"] as const) {
  test(`F4 tomb (${kind}): a finished delete leaves only a tombstone, and the owner counts as deleted long after the line's until`, async () => {
    const k = kit(kind), { key } = await signedInThenDeleted(k);
    await stillDeleted(k, key);
  });

  for (const [type, status, days] of [["subscription.active", "active", 45], ["subscription.expired", "expired", 75], ["subscription.renewed", "active", 400]] as const) {
    test(`F4 tomb (${kind}): a late ${type} ${days} days after the delete is ignored, writes nothing${status === "active" ? ", and keeps a refund line" : ""}`, async () => {
      const k = kit(kind), { key } = await signedInThenDeleted(k), when = NOW + days * DAY;
      const said = await hookFor(k, when)("msg_late", subEvent(type, status, when));
      expect(said).toEqual({ status: 200, outcome: "ignored" });
      expect((await k.store.refundsNeeded()).map((r) => r.id)).toEqual(status === "active" ? ["sub_1"] : []);
      await stillDeleted(k, key);
    });
  }

  test(`F4 tomb (${kind}): a late report payment after the line's until is ignored, with a refund line`, async () => {
    const k = kit(kind), { key } = await signedInThenDeleted(k), when = NOW + 60 * DAY;
    expect(await hookFor(k, when)("msg_pay", payEvent(when))).toEqual({ status: 200, outcome: "ignored" });
    expect((await k.store.refundsNeeded()).map((r) => r.id)).toEqual(["pay_1"]);
    await stillDeleted(k, key);
  });

  test(`F4 tomb (${kind}): every owner write landing after a finished delete is refused and writes nothing`, async () => {
    const k = kit(kind), { key } = await signedInThenDeleted(k), s = k.store;
    // What a racing caller writes after its own "deleted?" check passed before the delete.
    expect(await s.applySubscription(OWNER_ID, "sub_1", { plan: "plus", status: "active", customerId: "cus_1", customerMode: "test" }, NOW + 1)).toBe("deleted");
    expect(await s.setOwnerPlan!(OWNER_ID, { plan: "pro", status: "active" }, NOW + 1)).toBe("deleted");
    expect(await s.saveCustomer(OWNER_ID, "cus_9", "test")).toBe("deleted");
    expect(await s.addReport(OWNER_ID, "pay_9", NOW + 1, "test")).toBe("deleted");
    expect(await s.suspendOwner(OWNER_ID, { at: NOW + 1, caseId: "C1" })).toEqual({ tokensRevoked: 0, alreadySuspended: false, gone: true });
    expect(await s.restoreOwner(OWNER_ID, { at: NOW + 1 })).toBe(false);
    expect(await s.useReport(OWNER_ID, { now: NOW + 1 })).toEqual({ ok: false });
    expect(await s.start(OWNER_ID, { max: 5, usd: 1, now: NOW + 1, limits: null, id: "req_1" })).toEqual({ ok: false, why: "gone" });
    expect(await s.begin(OWNER_ID, 5, "req_2")).toBe(false);
    expect(await s.hold(OWNER_ID, 1, NOW + 1, { daily: 100, monthly: 100 } as never)).toBe(false);
    await s.finish(OWNER_ID, { id: "req_1", now: NOW + 2, record: { userId: OWNER_ID, model: "m", usd: 1, at: NOW + 2, complete: true,
      usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, web_search_requests: 0 } } });
    await s.record({ userId: OWNER_ID, model: "m", usd: 1, at: NOW + 3, complete: true, usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, web_search_requests: 0 } });
    await s.unhold(OWNER_ID, 1, "req_1");
    await s.end(OWNER_ID, "req_2");
    await expect(Promise.resolve().then(() => s.addUser("h_operator", FREE))).rejects.toThrow(/deleted/);
    expect(await s.suspensions()).toEqual([]);
    expect((await s.spent(OWNER_ID, NOW + 3)).month).toBe(0);
    await stillDeleted(k, key);
  });

  test(`F4 tomb (${kind}): the operator's suspend of a deleted owner says it was deleted and changes nothing`, async () => {
    const k = kit(kind), { key } = await signedInThenDeleted(k);
    let out = await runOperator(["--owner", OWNER_ID, "--apply", "--case", "C1"], { METADATA_USER_ID_SECRET: SECRET }, k.store, () => NOW + 50 * DAY);
    expect(out.code).toBe(1);   // not listed: nobody to find
    // Found before the delete, suspended after it (the race): the store refuses in the same step, and the operator says so.
    const racing = new Proxy(k.store, { get(t, p, r) {
      if (p === "listOwnerIds") return async () => [OWNER_ID];
      if (p === "isSuspended") return async () => false;
      const v = Reflect.get(t, p, r); return typeof v === "function" ? v.bind(t) : v;
    } });
    out = await runOperator(["--owner", OWNER_ID, "--apply", "--case", "C1"], { METADATA_USER_ID_SECRET: SECRET }, racing, () => NOW + 50 * DAY);
    expect(out.code).toBe(1);
    expect(out.lines.join(" ")).toMatch(/deleted/);
    expect(await k.store.suspensions()).toEqual([]);
    await stillDeleted(k, key);
  });

  test(`F4 tomb (${kind}): a fresh sign in after the delete still brings the account back, and the tombstone stays`, async () => {
    const k = kit(kind), { key } = await signedInThenDeleted(k), when = NOW + 50 * DAY;
    const t2 = await newToken(), n2 = await nonceAt(when);
    expect(await k.at(when).signIn(t2.hash, FREE, { email: "victim@example.com", nonceId: n2.id, nonceUntil: n2.until, now: when, deletedKey: key })).toBe(true);
    expect(await k.store.isDeletedOwner(OWNER_ID, key, when)).toBe(false);
    expect(await k.store.listOwnerIds()).toContain(OWNER_ID);
    if (kind === "durable") expect(ownerKeys(k)).toContain("tomb");
    // A webhook for the person who is back applies as for anyone.
    expect(await hookFor(k, when)("msg_back", subEvent("subscription.active", "active", when, "sub_2"))).toEqual({ status: 200, outcome: "applied" });
    expect((await k.store.billingOf(OWNER_ID)).subs.map(([id]) => id)).toEqual(["sub_2"]);
    expect(await k.store.refundsNeeded()).toEqual([]);
  });
}

// The refusal is final. The webhook checked "deleted?" before the delete (no), the delete ran whole, and a fresh sign in brought
// the person back before the webhook's write. The write landed in between the delete and the sign in in the old code's
// terms, and is refused here; the after write check would now find the owner present again, so only the refusal itself can
// keep the money: the event is answered as a deleted account's, with a refund line.
test("F4 tomb (durable): a subscription write refused by the tombstone stays refused even if the person signs back in before the answer", async () => {
  const k = kit("durable"), { key } = await signedInThenDeleted(kit("durable"));
  // A person on a fresh namespace: signed in, then the webhook is held before owner.applySub while a delete runs whole.
  const fake = k.fake;
  const t0 = await newToken(), n0 = await nonceAt(NOW + 1);
  expect(await k.store.signIn(t0.hash, FREE, { email: "victim@example.com", nonceId: n0.id, nonceUntil: n0.until, now: NOW + 1, deletedKey: key })).toBe(true);
  let release!: () => void, reached!: () => void, used = false;
  const gate = new Promise<void>((r) => (release = r)), atGate = new Promise<void>((r) => (reached = r));
  let afterApply!: () => void, applied!: () => void; const applyDone = new Promise<void>((r) => (applied = r)), holdAfter = new Promise<void>((r) => (afterApply = r));
  const held = { idFromName: (x: string) => fake.idFromName(x), get: (id: unknown) => ({ fetch: async (input: string, init?: RequestInit) => {
    const op = new URL(input).pathname;
    if (!used && op === "/owner.applySub") { used = true; reached(); await gate; const r = await fake.get(id as never).fetch(input, init); applied(); await holdAfter; return r; }
    return fake.get(id as never).fetch(input, init);
  } }) } as unknown as NamespaceLike;
  const deliver = hookFor(k, NOW + 2, held);
  const said = deliver("msg_race", subEvent("subscription.active", "active", NOW + 2));
  await atGate;
  expect((await k.store.deleteAccount(OWNER_ID, { key, now: NOW + 2, hash: t0.hash })).ok).toBe(true);
  release();
  await applyDone;
  expect(ownerKeys(k)).toEqual(["tomb"]);   // the write was refused in the same step
  // The person signs in again before the webhook answers.
  const t3 = await newToken(), n3 = await nonceAt(NOW + 3);
  expect(await new DurableStore(fake, () => NOW + 3).signIn(t3.hash, FREE, { email: "victim@example.com", nonceId: n3.id, nonceUntil: n3.until, now: NOW + 3, deletedKey: key })).toBe(true);
  afterApply();
  expect(await said).toEqual({ status: 200, outcome: "ignored" });
  expect((await k.store.refundsNeeded()).map((r) => r.id)).toEqual(["sub_1"]);
  expect((await k.store.billingOf(OWNER_ID)).subs).toEqual([]);
});

test("F4 tomb (memory): a subscription write refused by the tombstone stays refused even if the person signs back in before the answer", async () => {
  const store = new MemoryStore(), key = await deletedKey(OWNER_ID, SECRET), t1 = await newToken(), n1 = await nonceAt(NOW);
  expect(await store.signIn(t1.hash, FREE, { email: "victim@example.com", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  // Just before the webhook's write lands, the delete runs whole; just after it, the person signs in again.
  const racing = new Proxy(store, { get(t, p, r) {
    if (p === "applySubscription") return async (...a: Parameters<Store["applySubscription"]>) => {
      expect((await store.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash })).ok).toBe(true);
      const out = await t.applySubscription(...a);
      const t2 = await newToken(), n2 = await nonceAt(NOW + 1);
      expect(await store.signIn(t2.hash, FREE, { email: "victim@example.com", nonceId: n2.id, nonceUntil: n2.until, now: NOW + 1, deletedKey: key })).toBe(true);
      return out;
    };
    const v = Reflect.get(t, p, r); return typeof v === "function" ? v.bind(t) : v;
  } }) as Store;
  const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
    ledger: new MemoryDodoLedger(), links: new MemoryLinkBook(), ...storeHooks(racing, () => SECRET), now: () => NOW + 2 });
  const body = JSON.stringify(await withOwnerSig(subEvent("subscription.active", "active", NOW + 2), SECRET));
  const res = await hook(new Request("https://api.example/webhooks/dodo", { method: "POST", headers: await signDodoForTest("msg_m", body, WH_SECRET, Math.floor((NOW + 2) / 1000)), body }));
  expect(res.status).toBe(200);
  expect((JSON.parse(await res.text()) as { outcome: string }).outcome).toBe("ignored");
  expect((await store.refundsNeeded()).map((r) => r.id)).toEqual(["sub_1"]);
  expect((await store.billingOf(OWNER_ID)).subs).toEqual([]);
});
