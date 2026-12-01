// Security audit run 2, finding 4, tombstone round, fix round 4 (20 Nov 2026), from re-attack round 3: an event the store
// refused as "deleted" left no trace of its time. After a fresh sign in, an older event for the same subscription (Dodo does
// not promise order) that was still newer than the tombstone's time applied, and gave Pro nobody pays for. Every refusal now
// raises the tombstone's time for that subscription in the same call (owner.applySub, owner.tombSub, and the memory store).
import { expect, test } from "bun:test";
import { DurableDodoLedger, DurableLinkBook, DurableStore } from "../src/store-do.ts";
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
const OWNER_ID = "google:109876543210";
const iso = (ms: number) => new Date(ms).toISOString();
let seq = 0;
async function nonceAt(at: number) { const n = await checkNonce(await makeNonce(SECRET, at + (seq++)), SECRET, at); if (!n.ok) throw new Error("nonce"); return n; }
async function signedIn(s: Store, at: number) {
  const t = await newToken(), n = await nonceAt(at), key = await deletedKey(OWNER_ID, SECRET);
  expect(await s.signIn(t.hash, { id: OWNER_ID, plan: "free", status: "active" }, { email: "v@x", nonceId: n.id, nonceUntil: n.until, now: at, deletedKey: key })).toBe(true);
  return { t, key };
}
const ev = (type: string, status: string, when: number, extra: Record<string, unknown> = {}) => ({ business_id: "bus_1", type, timestamp: iso(when),
  data: { payload_type: "Subscription", subscription_id: "sub_1", product_id: "pdt_month", status, customer: { customer_id: "cus_1", email: "v@x" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(NOW + 30 * DAY), ...extra } });

for (const kind of ["durable", "memory"] as const) {
  test(`re-attack r3 (${kind}): a cancel refused while deleted is forgotten, and an older undo-cancel then gives free Pro`, async () => {
    const fake = new FakeNamespace(), mem = new MemoryStore(), memLedger = new MemoryDodoLedger(() => NOW), memLinks = new MemoryLinkBook();
    const store = (at: number): Store => kind === "durable" ? new DurableStore(fake, () => at) : mem;
    const deliver = async (id: string, e: Record<string, unknown>, when: number) => {
      const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
        ledger: kind === "durable" ? new DurableDodoLedger(fake, () => when) : memLedger, links: kind === "durable" ? new DurableLinkBook(fake) : memLinks,
        ...storeHooks(store(when), () => SECRET), now: () => when });
      const body = JSON.stringify(await withOwnerSig(e, SECRET));
      const res = await hook(new Request("https://x/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(when / 1000)), body }));
      return (JSON.parse(await res.text()) as { outcome: string }).outcome;
    };
    let { t, key } = await signedIn(store(NOW), NOW);
    // In Dodo, all before the delete: Pro bought (1h), cancel at period end (3h), undo the cancel (3.5h), cancel now (3.6h).
    expect(await deliver("m1", ev("subscription.active", "active", NOW + HOUR), NOW + HOUR)).toBe("applied");
    expect(await deliver("m3", ev("subscription.updated", "active", NOW + 3 * HOUR, { cancel_at_next_billing_date: true }), NOW + 3 * HOUR)).toBe("applied");
    // The person deletes at 4h (a cancel at period end does not block it). The 3.5h and 3.6h deliveries are late.
    expect((await store(NOW + 4 * HOUR).deleteAccount(OWNER_ID, { key, now: NOW + 4 * HOUR, hash: t.hash })).ok).toBe(true);
    console.log("cancel now (3.6h), delivered at 5h:", await deliver("m36", ev("subscription.cancelled", "cancelled", NOW + 3.6 * HOUR), NOW + 5 * HOUR));
    ({ t } = await signedIn(store(NOW + 6 * HOUR), NOW + 6 * HOUR));
    // Without the delete this would be stale (older than the 3.6h cancel). After it, it applies.
    const late = await deliver("m35", ev("subscription.updated", "active", NOW + 3.5 * HOUR, { cancel_at_next_billing_date: false }), NOW + 7 * HOUR);
    const plan = await store(NOW + 7 * HOUR).planOfOwner!(OWNER_ID);
    const user = await store(NOW + 40 * DAY).userByTokenHash(t.hash);
    console.log(kind, "late undo-cancel outcome:", late, "plan:", plan, "user 40 days later:", JSON.stringify(user));
    expect(late).toBe("stale");
    expect(plan).toBe("free");
  });
}

test("control (durable): the same deliveries with no delete leave the person on free", async () => {
  const fake = new FakeNamespace(), s = new DurableStore(fake, () => NOW);
  const deliver = async (id: string, e: Record<string, unknown>, when: number) => {
    const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
      ledger: new DurableDodoLedger(fake, () => when), links: new DurableLinkBook(fake), ...storeHooks(new DurableStore(fake, () => when), () => SECRET), now: () => when });
    const body = JSON.stringify(await withOwnerSig(e, SECRET));
    const res = await hook(new Request("https://x/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(when / 1000)), body }));
    return (JSON.parse(await res.text()) as { outcome: string }).outcome;
  };
  await signedIn(s, NOW);
  await deliver("m1", ev("subscription.active", "active", NOW + HOUR), NOW + HOUR);
  await deliver("m3", ev("subscription.updated", "active", NOW + 3 * HOUR, { cancel_at_next_billing_date: true }), NOW + 3 * HOUR);
  expect(await deliver("m36", ev("subscription.cancelled", "cancelled", NOW + 3.6 * HOUR), NOW + 5 * HOUR)).toBe("applied");
  expect(await deliver("m35", ev("subscription.updated", "active", NOW + 3.5 * HOUR, { cancel_at_next_billing_date: false }), NOW + 7 * HOUR)).toBe("stale");
  expect(await s.planOfOwner!(OWNER_ID)).toBe("free");
});
