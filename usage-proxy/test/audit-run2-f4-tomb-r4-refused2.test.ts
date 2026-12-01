// Security audit run 2, finding 4, tombstone round, fix round 4 (20 Nov 2026), from re-attack round 3. Fix round 3 found:
//  1. In memory store: MemoryStore.finish checked the tombstone, then awaited end() and unhold(), then booked the record. A
//     delete ran whole in one of those waits, and the record and its spend landed on the deleted owner. finish now checks once
//     and does every write after it with no await in between, as the durable store's owner.finish does in one call.
//  2. Durable store: the wipe took each subscription's newest event time with it. Once a fresh sign in brought the account
//     back, an older Dodo event for a subscription cancelled before the delete was no longer stale, and gave Pro nobody pays
//     for. The tombstone now keeps each subscription's newest time (only the times, by subscription id), and owner.applySub
//     and owner.lastAt read it too. The in memory store mirrors it.
// Fix round 4: a subscription event refused while the owner was deleted (the cancel below) raises that subscription's time on
// the tombstone, so its older sibling, delivered after a fresh sign in, is stale.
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
const subEvent = (type: string, status: string, when: number, subId = "sub_2") => ({ business_id: "bus_1", type, timestamp: iso(when),
  data: { payload_type: "Subscription", subscription_id: subId, product_id: "pdt_month", status, customer: { customer_id: "cus_2", email: "v@example.com" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(when + 30 * DAY) } });

for (const kind of ["durable", "memory"] as const) {
  test(`RE-ATTACK (${kind}): a newer event refused while deleted is not remembered, so its older sibling gives Pro after a fresh sign in`, async () => {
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
    const { t } = await signedIn(store(NOW), OWNER_ID, NOW);
    // Delete with no subscription. A checkout opened before it is paid after it: Dodo's subscription.active (+2h) is delayed
    // (a retry after a 5xx, or simply out of order). The subscription is then cancelled (+3h, refund line, operator cancels).
    expect((await store(NOW + HOUR).deleteAccount(OWNER_ID, { key, now: NOW + HOUR, hash: t.hash })).ok).toBe(true);
    const cancelled = await deliver("msg_c", subEvent("subscription.cancelled", "cancelled", NOW + 3 * HOUR), NOW + 3 * HOUR);
    console.log(kind, "cancelled while deleted ->", cancelled);
    // Weeks later, after the deleted line's until, the person signs up again.
    const back = NOW + 40 * DAY;
    await signedIn(store(back), OWNER_ID, back);
    const late = await deliver("msg_a", subEvent("subscription.active", "active", NOW + 2 * HOUR), back + HOUR);
    console.log(kind, "older active after fresh sign in ->", late, "plan:", await store(back + HOUR).planOfOwner!(OWNER_ID));
    if (kind === "durable") console.log("tomb:", JSON.stringify(fake.storageOf(OWNER(OWNER_ID))!.data.get("tomb")));
    expect(late).toBe("stale");
    expect(await store(back + HOUR).planOfOwner!(OWNER_ID)).toBe("free");
  });
}
