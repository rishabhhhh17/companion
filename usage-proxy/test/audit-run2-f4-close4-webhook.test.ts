// Security audit run 2, finding 4, close round 4 (from the re-attack of close round 3): the Dodo webhook racing a delete. The
// real Worker webhook route on the fake Durable Object namespace; the webhook is held just before owner.applySub (its deleted
// check already said no) while a whole delete runs. The webhook then checks again after its writes and clears the wiped owner.
import { expect, test } from "bun:test";
import { handle, type Env } from "../src/worker.ts";
import { DurableStore, OWNER, PAYMENTS, type NamespaceLike } from "../src/store-do.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { signDodoForTest } from "../src/dodo.ts";
import { DODO_TEST_BASE } from "../src/dodo-api.ts";
import { FakeNamespace } from "./fake-do.ts";
import { withOwnerSig } from "./owner-sig-fixture.ts";

const NOW = Date.UTC(2026, 10, 19, 12, 0, 0);
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const USER_SECRET = "founder-test-user-id-secret-0123456789abcdef";
const HOOK_SECRET = `whsec_${btoa("dodo-payments-test-secret-012345")}`;
const TABLE = JSON.stringify({ pdt_month: { item: "pro_monthly", plan: "pro" }, pdt_report: { item: "report", once: true } });
const OWNER_ID = "google:109876543210";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;

test("F4 close 4: a subscription webhook held past its deleted check leaves the owner a finished delete emptied empty, with a refund line", async () => {
  const fake = new FakeNamespace(), plain = new DurableStore(fake, () => NOW);
  const key = await deletedKey(OWNER_ID, USER_SECRET);
  const n = await checkNonce(await makeNonce(USER_SECRET, NOW), USER_SECRET, NOW); if (!n.ok) throw new Error("nonce");
  const t1 = await newToken();
  expect(await plain.signIn(t1.hash, FREE, { email: "victim@example.com", nonceId: n.id, nonceUntil: n.until, now: NOW, deletedKey: key })).toBe(true);

  // Hold the webhook's owner.applySub once.
  let release!: () => void; const gate = new Promise<void>((r) => (release = r));
  let reached!: () => void; const atGate = new Promise<void>((r) => (reached = r));
  let used = false;
  const held = { idFromName: (x: string) => fake.idFromName(x), get: (id: unknown) => ({ fetch: async (input: string, init?: RequestInit) => {
    if (!used && new URL(input).pathname === "/owner.applySub") { used = true; reached(); await gate; }
    return fake.get(id as never).fetch(input, init);
  } }) } as unknown as NamespaceLike;
  const env = { STORE: held, PROXY_ON: "on", ANTHROPIC_API_KEY: "sk-ant-api03-STAND-IN-KEY-000000000000000000", METADATA_USER_ID_SECRET: USER_SECRET,
    UPSTREAM_BASE: "http://127.0.0.1:9", PAYMENTS_ON: "on", PAYMENT_PROVIDER: "dodo", DODO_API_BASE: DODO_TEST_BASE, DODO_PRODUCTS: TABLE,
    DODO_WEBHOOK_SECRET: HOOK_SECRET, DODO_PAYMENTS_API_KEY: "dodo_test_STAND-IN-KEY-0000" } as unknown as Env;

  const body = JSON.stringify(await withOwnerSig({ business_id: "bus_1", type: "subscription.active", timestamp: iso(NOW - 1000),
    data: { payload_type: "Subscription", subscription_id: "sub_1", product_id: "pdt_month", status: "active", customer: { customer_id: "cus_1", email: "victim@example.com" },
      metadata: { companion_user_id: OWNER_ID }, next_billing_date: iso(NOW + 30 * DAY), cancel_at_next_billing_date: false } }, USER_SECRET));
  const waits: Promise<unknown>[] = [];
  const hook = handle(new Request("https://usage.example/webhooks/dodo", { method: "POST", headers: await signDodoForTest("msg_1", body, HOOK_SECRET, Math.floor(NOW / 1000)), body }),
    env, { waitUntil: (p) => { waits.push(p); } }, () => NOW);

  // 1. The webhook checked "deleted?" (no line yet: no), learned the link, and is held before owner.applySub.
  await atGate;
  // 2. The person deletes their account; the delete runs whole and finishes.
  const d = await plain.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash });
  expect(d.ok).toBe(true);
  expect([...fake.storageOf(OWNER(OWNER_ID))!.data.keys()]).toEqual(["tomb"]);
  // 3. The webhook goes on.
  release();
  const res = await hook; await Promise.all(waits);
  const after = [...fake.storageOf(OWNER(OWNER_ID))!.data.keys()];
  const pay = JSON.stringify([...fake.storageOf(PAYMENTS)!.data]);
  const text = await res.clone().text();
  console.log("webhook status", res.status, text);
  expect(JSON.parse(text).outcome).toBe("ignored");
  console.log("owner keys after a finished delete:", after);
  console.log("owner object:", JSON.stringify([...fake.storageOf(OWNER(OWNER_ID))!.data]));
  console.log("payments object:", pay);
  console.log("refund lines:", JSON.stringify(await plain.refundsNeeded()));
  // The delete's promise: the deleted owner's object is empty, and the Google id is gone from storage.
  expect(after).toEqual(["tomb"]);
  expect(pay.includes(OWNER_ID)).toBe(false);
  // Money for the deleted account is a refund line for the operator, and the event is answered as a deleted account's.
  expect(res.status).toBe(200);
  expect((await plain.refundsNeeded()).map((r) => r.id)).toEqual(["sub_1"]);
});
