// Security audit run 2, finding 4, close round 4 (20 Nov 2026): random orderings of a delete (D) racing the Dodo webhook, with
// replays (R) and fresh sign ins (F) mixed in, one Durable Object call let through at a time. The webhook is the real one
// (createDodoWebhook with storeHooks, the link book and the ledger on the same objects as in the Worker):
//   S  a signed subscription.active for sub_1 (customer cus_1): money that charges again
//   P  a signed payment.succeeded for the report, pay_1 (customer cus_2)
// Shared by the quick suite test and the full .slow run.
import { expect, test } from "bun:test";
import { DurableDodoLedger, DurableLinkBook, DurableStore, OWNER, type NamespaceLike } from "../src/store-do.ts";
import { createDodoWebhook, signDodoForTest } from "../src/dodo.ts";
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
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
export const SHAPES = ["SD", "DS", "PD", "DP", "SPD", "SDP", "RSD", "SDF", "FSD", "SDD", "PDF", "SDR"];
let seq = 0;
async function nonceIds() { const n = await checkNonce(await makeNonce(SECRET, NOW + (seq++)), SECRET, NOW); if (!n.ok) throw new Error("nonce"); return n; }

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

function scheduled(fake: FakeNamespace, rand: () => number) {
  const pending: (() => void)[] = [];
  const ns = { idFromName: (n: string) => fake.idFromName(n), get: (id: unknown) => ({ fetch: async (input: string, init?: RequestInit) => {
    await new Promise<void>((r) => pending.push(r));
    return fake.get(id as never).fetch(input, init);
  } }) } as unknown as NamespaceLike;
  async function run(ps: Promise<unknown>[]) {
    let done = 0; ps.forEach((p) => p.then(() => done++, () => done++));
    while (done < ps.length) {
      for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
      if (pending.length) { const i = Math.floor(rand() * pending.length); pending.splice(i, 1)[0]!(); }
    }
  }
  return { ns, run };
}

const subEvent = { business_id: "bus_1", type: "subscription.active", timestamp: new Date(NOW - 500).toISOString(),
  data: { payload_type: "Subscription", subscription_id: "sub_1", product_id: "pdt_month", status: "active", customer: { customer_id: "cus_1", email: "a@x" },
    metadata: { companion_user_id: OWNER_ID }, next_billing_date: new Date(NOW + 30 * DAY).toISOString() } };
const payEvent = { business_id: "bus_1", type: "payment.succeeded", timestamp: new Date(NOW - 400).toISOString(),
  data: { payload_type: "Payment", payment_id: "pay_1", product_cart: [{ product_id: "pdt_report" }], customer: { customer_id: "cus_2", email: "a@x" },
    metadata: { companion_user_id: OWNER_ID } } };

async function scenario(seed: number, shape: string) {
  const fake = new FakeNamespace(), plain = new DurableStore(fake, () => NOW);
  const key = await deletedKey(OWNER_ID, SECRET);
  const t1 = await newToken(), n1 = await nonceIds();
  expect(await plain.signIn(t1.hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  const sch = scheduled(fake, rng(seed));
  const mk = () => new DurableStore(sch.ns, () => NOW);
  const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
    ledger: new DurableDodoLedger(sch.ns, () => NOW), links: new DurableLinkBook(sch.ns), ...storeHooks(mk(), () => SECRET), now: () => NOW });
  const deliver = async (id: string, ev: unknown) => {
    const body = JSON.stringify(await withOwnerSig(ev as Record<string, unknown>, SECRET));
    const res = await hook(new Request("https://api.example/webhooks/dodo", { method: "POST", headers: await signDodoForTest(id, body, WH_SECRET, Math.floor(NOW / 1000)), body }));
    return `${res.status} ${await res.text()}`;
  };
  const ps: Promise<unknown>[] = [];
  const replay = async () => mk().signIn((await newToken()).hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key });
  for (const c of shape) {
    if (c === "R") ps.push(replay());
    if (c === "D") ps.push(mk().deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash }));
    if (c === "F") { const n = await nonceIds(); ps.push((async () => mk().signIn((await newToken()).hash, FREE, { email: "b@x", nonceId: n.id, nonceUntil: n.until, now: NOW, deletedKey: key }))()); }
    if (c === "S") ps.push(deliver("msg_s", subEvent));
    if (c === "P") ps.push(deliver("msg_p", payEvent));
  }
  await sch.run(ps);
  const results = await Promise.allSettled(ps);
  // Read straight from storage: owner.present clears an owner it finds not present, which would hide what was left.
  const obj = fake.storageOf(OWNER(OWNER_ID))!;
  const present = obj.data.has("email") || ((obj.data.get("tokens") as unknown[] | undefined) ?? []).length > 0;
  const dump = JSON.stringify(fake.dump());
  const listed = (await plain.listOwnerIds()).includes(OWNER_ID);
  const refunds = (await plain.refundsNeeded()).map((r) => r.id);
  const billing = JSON.stringify(obj.data.get("billing") ?? null);
  const problems: string[] = [];
  if (present !== listed) problems.push(`present=${present} listed=${listed}`);
  if (!present && besideTomb(obj).length) problems.push(`owner not present but holds ${besideTomb(obj)}`);
  if (!present && dump.includes(OWNER_ID)) problems.push(`Google id still in storage: ${dump.slice(Math.max(0, dump.indexOf(OWNER_ID) - 200), dump.indexOf(OWNER_ID) + 60)}`);
  if (!present && dump.includes("a@x")) problems.push("email kept");
  // Money is never lost: what was paid is on the person who is here, or a refund line for the operator.
  if (shape.includes("S") && !(present && billing.includes("sub_1")) && !refunds.includes("sub_1")) problems.push("subscription neither kept nor flagged for a refund");
  // A report credit is not a subscription, so it does not refuse a delete: one written before the wipe goes with the account,
  // as for any delete after a payment. One the webhook answers as a deleted account's ("ignored") is a refund line.
  shape.split("").forEach((c, i) => {
    const r = results[i]!, said = r.status === "fulfilled" ? String(r.value) : "";
    if (c === "P" && said.includes('"ignored"') && !refunds.includes("pay_1")) problems.push("report payment for a deleted account without a refund line");
    if (c === "P" && said.includes('"applied"') && !refunds.includes("pay_1") && !(present && billing.includes("pay_1")) && !results.some((x, j) => shape[j] === "D" && x.status === "fulfilled" && JSON.stringify(x.value).includes('"ok":true'))) problems.push("report payment applied and lost");
  });
  // A replayed nonce never gets in.
  shape.split("").forEach((c, i) => { const r = results[i]!; if (c === "R" && r.status === "fulfilled" && r.value === true) problems.push("replay succeeded"); });
  return { problems, results: results.map((r) => r.status === "fulfilled" ? JSON.stringify(r.value) : "err:" + (r.reason as Error).message) };
}

/** One test per shape, `seeds` random orderings each. */
export function fuzzShapes(seeds: number, label: string) {
  for (const shape of SHAPES) {
    test(`F4 close 4 ${label}: ${shape}, ${seeds} orderings`, async () => {
      const bad: string[] = [];
      for (let seed = 1; seed <= seeds; seed++) {
        const r = await scenario(seed * 7919 + shape.length, shape);
        if (r.problems.length) bad.push(`seed ${seed}: ${r.problems.join("; ")} results=${r.results.join(",")}`);
      }
      expect(bad.slice(0, 3)).toEqual([]);
    }, 600_000);
  }
}
