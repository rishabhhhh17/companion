// Security audit run 2, finding 4, tombstone round, fix round 4 (20 Nov 2026), my own re-attack after closing round 3: a Dodo
// subscription event with no subscription_id is ordered by the owner's plan time (planAt), not by a subscription. The delete's
// wipe took planAt with it and the tombstone kept no copy, and an unscoped event refused while deleted left no time either.
// After a fresh sign in, an older unscoped event (Dodo does not promise order, and retries for about 37 hours) applied and gave
// Pro nobody pays for. The tombstone now keeps the plan time too, and an unscoped refusal raises it in the same call.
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
// No subscription_id: the webhook orders it by the owner's plan time.
const ev = (type: string, status: string, when: number) => ({ business_id: "bus_1", type, timestamp: iso(when),
  data: { payload_type: "Subscription", product_id: "pdt_month", status, customer: { customer_id: "cus_1", email: "v@x" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(NOW + 30 * DAY) } });

for (const kind of ["durable", "memory"] as const) {
  for (const when of ["before", "while"] as const) {
    test(`fix round 4 (${kind}): an unscoped cancel ${when === "before" ? "applied before" : "refused while"} deleted keeps an older unscoped active stale after a fresh sign in`, async () => {
      const fake = new FakeNamespace(), mem = new MemoryStore(), memLedger = new MemoryDodoLedger(() => NOW), memLinks = new MemoryLinkBook();
      const store = (at: number): Store => kind === "durable" ? new DurableStore(fake, () => at) : mem;
      const deliver = async (id: string, e: Record<string, unknown>, at: number) => {
        const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
          ledger: kind === "durable" ? new DurableDodoLedger(fake, () => at) : memLedger, links: kind === "durable" ? new DurableLinkBook(fake) : memLinks,
          ...storeHooks(store(at), () => SECRET), now: () => at });
        const body = JSON.stringify(await withOwnerSig(e, SECRET));
        const res = await hook(new Request("https://x/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(at / 1000)), body }));
        return (JSON.parse(await res.text()) as { outcome: string }).outcome;
      };
      let { t, key } = await signedIn(store(NOW), NOW);
      if (when === "before") {
        expect(await deliver("u_c", ev("subscription.cancelled", "cancelled", NOW + 2 * HOUR), NOW + 2 * HOUR)).toBe("applied");
        expect((await store(NOW + 3 * HOUR).deleteAccount(OWNER_ID, { key, now: NOW + 3 * HOUR, hash: t.hash })).ok).toBe(true);
      } else {
        expect((await store(NOW + HOUR).deleteAccount(OWNER_ID, { key, now: NOW + HOUR, hash: t.hash })).ok).toBe(true);
        expect(await deliver("u_c", ev("subscription.cancelled", "cancelled", NOW + 2 * HOUR), NOW + 2 * HOUR)).toBe("ignored");
      }
      ({ t } = await signedIn(store(NOW + 5 * HOUR), NOW + 5 * HOUR));
      // The older active (1.5h), a late Dodo retry, arrives after the fresh sign in.
      const late = await deliver("u_a", ev("subscription.active", "active", NOW + 1.5 * HOUR), NOW + 6 * HOUR);
      expect(late).toBe("stale");
      expect(await store(NOW + 6 * HOUR).planOfOwner!(OWNER_ID)).toBe("free");
    });
  }
}
