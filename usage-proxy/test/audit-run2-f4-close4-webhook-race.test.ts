// Security audit run 2, finding 4, close round 4: after a finished delete the owner object is empty, unlisted and counted
// deleted. A Dodo webhook checks "deleted?" and then applies in separate steps; a delete runs whole in between. The webhook
// checks again after its writes, so nothing stays on the wiped owner and the money is a refund line. Both stores.
import { expect, test } from "bun:test";
import { DurableStore, OWNER } from "../src/store-do.ts";
import { MemoryStore, type Store } from "../src/store.ts";
import { createDodoWebhook, MemoryDodoLedger, MemoryLinkBook, signDodoForTest } from "../src/dodo.ts";
import { DurableLinkBook } from "../src/store-do.ts";
import { storeHooks } from "../src/billing-routes.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { FakeNamespace, besideTomb } from "./fake-do.ts";
import { withOwnerSig } from "./owner-sig-fixture.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0), DAY = 86_400_000;
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const WH_SECRET = "whsec_" + Buffer.from("test-webhook-secret-0123456789").toString("base64");
const OWNER_ID = "google:109876543210";

for (const kind of ["durable", "memory"] as const) {
  test(`${kind}: a webhook whose deleted check ran just before a delete leaves nothing on the wiped owner`, async () => {
    const fake = new FakeNamespace();
    const store: Store = kind === "durable" ? new DurableStore(fake, () => NOW) : new MemoryStore();
    const key = await deletedKey(OWNER_ID, SECRET);
    const n = await checkNonce(await makeNonce(SECRET, NOW), SECRET, NOW); if (!n.ok) throw new Error("nonce");
    const t1 = await newToken();
    expect(await store.signIn(t1.hash, { id: OWNER_ID, plan: "free", status: "active" }, { email: "a@x", nonceId: n.id, nonceUntil: n.until, now: NOW, deletedKey: key })).toBe(true);

    // The delete runs whole right after the webhook's deleted check answered "no".
    let deleted: unknown = null;
    const racing = new Proxy(store, { get(t, p, r) {
      const v = Reflect.get(t, p, r);
      if (p === "isDeletedOwner") return async (...a: unknown[]) => { const x = await (v as Function).apply(t, a); if (deleted === null) deleted = await t.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash }); return x; };
      return typeof v === "function" ? v.bind(t) : v;
    } }) as Store;
    const links = kind === "durable" ? new DurableLinkBook(fake) : new MemoryLinkBook();
    const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
      ledger: new MemoryDodoLedger(() => NOW), links, ...storeHooks(racing, () => SECRET), now: () => NOW });
    const ev = { business_id: "bus_1", type: "subscription.active", timestamp: new Date(NOW - 500).toISOString(),
      data: { payload_type: "Subscription", subscription_id: "sub_1", product_id: "pdt_month", status: "active", customer: { customer_id: "cus_1", email: "a@x" }, metadata: { companion_user_id: OWNER_ID }, next_billing_date: new Date(NOW + 30 * DAY).toISOString() } };
    const body = JSON.stringify(await withOwnerSig(ev, SECRET));
    const res = await hook(new Request("https://api.example/webhooks/dodo", { method: "POST", headers: await signDodoForTest("msg_1", body, WH_SECRET, Math.floor(NOW / 1000)), body }));
    console.log(kind, "delete:", JSON.stringify(deleted), "webhook:", res.status, await res.text());
    expect(deleted).toEqual({ ok: true, leftovers: 0 });

    const billing = await store.billingOf(OWNER_ID);
    const plan = await store.planOfOwner?.(OWNER_ID);
    const refunds = await store.refundsNeeded();
    if (kind === "durable") console.log("owner object after the finished delete:", JSON.stringify([...(fake.storageOf(OWNER(OWNER_ID))?.data ?? [])]));
    console.log(kind, "billing:", JSON.stringify(billing), "plan:", plan, "refund lines:", JSON.stringify(refunds));
    if (kind === "durable") expect(besideTomb(fake.storageOf(OWNER(OWNER_ID)))).toEqual([]);   // the delete's promise: nothing but the tombstone
    expect(billing.subs).toEqual([]);          // nothing kept for the deleted account
    expect(refunds.map((r) => r.id)).toEqual(["sub_1"]);   // money for a deleted account is a refund line
  });
}
