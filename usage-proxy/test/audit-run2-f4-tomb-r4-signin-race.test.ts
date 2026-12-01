// Security audit run 2, finding 4, tombstone round, fix round 4 (20 Nov 2026), my own re-attack: the webhook's deleted check
// and the refused event's time on the tombstone must be one step. If the time were kept in a later call, a fresh sign in and an
// older event for the same subscription could both land in between: the older event applied (nothing newer was kept yet) and
// gave Pro for a subscription Dodo had cancelled. The store keeps the time in the same call as the check (owner.deleted with
// `refused`, and the memory store's isDeletedOwner in one synchronous step).
import { expect, test } from "bun:test";
import { DurableDodoLedger, DurableLinkBook, DurableStore } from "../src/store-do.ts";
import { MemoryStore, type Store } from "../src/store.ts";
import { createDodoWebhook, MemoryDodoLedger, MemoryLinkBook, signDodoForTest, type DodoWebhookDeps } from "../src/dodo.ts";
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
const ev = (type: string, status: string, when: number, subId: string | null) => ({ business_id: "bus_1", type, timestamp: iso(when),
  data: { payload_type: "Subscription", ...(subId ? { subscription_id: subId } : {}), product_id: "pdt_month", status, customer: { customer_id: "cus_1", email: "v@x" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(NOW + 30 * DAY) } });

for (const kind of ["durable", "memory"] as const) {
  for (const subId of ["sub_9", null] as const) {
    test(`fix round 4 (${kind}, ${subId ? "with" : "no"} subscription id): a fresh sign in and an older event right after the deleted check still find the refused time`, async () => {
      const fake = new FakeNamespace(), mem = new MemoryStore(), memLedger = new MemoryDodoLedger(() => NOW), memLinks = new MemoryLinkBook();
      const store = (at: number): Store => kind === "durable" ? new DurableStore(fake, () => at) : mem;
      const hookAt = (at: number, wrap?: (deps: DodoWebhookDeps) => DodoWebhookDeps) => {
        const deps: DodoWebhookDeps = { secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
          ledger: kind === "durable" ? new DurableDodoLedger(fake, () => at) : memLedger, links: kind === "durable" ? new DurableLinkBook(fake) : memLinks,
          ...storeHooks(store(at), () => SECRET), now: () => at } as DodoWebhookDeps;
        return createDodoWebhook(wrap ? wrap(deps) : deps);
      };
      const send = async (hook: (r: Request) => Promise<Response>, id: string, e: Record<string, unknown>, at: number) => {
        const body = JSON.stringify(await withOwnerSig(e, SECRET));
        const res = await hook(new Request("https://x/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(at / 1000)), body }));
        return (JSON.parse(await res.text()) as { outcome: string }).outcome;
      };
      const { t, key } = await signedIn(store(NOW), NOW);
      expect((await store(NOW + HOUR).deleteAccount(OWNER_ID, { key, now: NOW + HOUR, hash: t.hash })).ok).toBe(true);
      // The cancel (3h) is delivered at 4h. Right after its deleted check says yes, the person signs in again, and the older
      // active (2h) for the same subscription is delivered and handled whole, before the cancel's handling goes on.
      let older = "";
      const racing = hookAt(NOW + 4 * HOUR, (deps) => ({ ...deps, deleted: async (who, now, refused) => {
        const gone = await deps.deleted!(who, now, refused);
        if (gone && !older) {
          await signedIn(store(NOW + 4 * HOUR), NOW + 4 * HOUR);
          older = await send(hookAt(NOW + 4 * HOUR), "m_a", ev("subscription.active", "active", NOW + 2 * HOUR, subId), NOW + 4 * HOUR);
        }
        return gone;
      } }));
      expect(await send(racing, "m_c", ev("subscription.cancelled", "cancelled", NOW + 3 * HOUR, subId), NOW + 4 * HOUR)).toBe("ignored");
      expect(older).toBe("stale");
      expect(await store(NOW + 5 * HOUR).planOfOwner!(OWNER_ID)).toBe("free");
    });
  }
}
