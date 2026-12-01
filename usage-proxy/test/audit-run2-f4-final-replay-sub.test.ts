// Security audit run 2, finding 4, final round (20 Nov 2026): a replayed old ID token (R), the Dodo subscription.active
// webhook (S) and a delete (D), each Durable Object call stepped by hand. The replay's owner.signIn lands on the wiped owner
// after the webhook's write. Its token used to make the owner look present to the webhook's after-write check, which answered
// "applied"; then owner.lateLine refused the replay and emptied the owner whole, taking the subscription with it: no refund
// line, and the customer link kept the Google id. Now the replay is kept as pending on an owner with nobody in it, so the
// check finds the owner deleted, flags the refund and forgets the link.
import { expect, test } from "bun:test";
import { DurableDodoLedger, DurableLinkBook, DurableStore, OWNER, type NamespaceLike } from "../src/store-do.ts";
import { createDodoWebhook, signDodoForTest } from "../src/dodo.ts";
import { storeHooks } from "../src/billing-routes.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { FakeNamespace } from "./fake-do.ts";
import { withOwnerSig } from "./owner-sig-fixture.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0), DAY = 86_400_000;
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const WH_SECRET = "whsec_" + Buffer.from("test-webhook-secret-0123456789").toString("base64");
const OWNER_ID = "google:109876543210";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
const tick = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };

type P = { actor: string; op: string; go: () => void };
function gated(fake: FakeNamespace, actor: string, pending: P[]): NamespaceLike {
  return { idFromName: (n: string) => fake.idFromName(n), get: (id: unknown) => ({ fetch: async (input: string, init?: RequestInit) => {
    await new Promise<void>((r) => pending.push({ actor, op: `${(id as { name: string }).name} ${new URL(input).pathname.slice(1)}`, go: r }));
    return fake.get(id as never).fetch(input, init);
  } }) } as unknown as NamespaceLike;
}

test("F4 final: a replay on the wiped owner does not hide the delete from the webhook, so the subscription gets a refund line", async () => {
  const fake = new FakeNamespace(), plain = new DurableStore(fake, () => NOW), key = await deletedKey(OWNER_ID, SECRET);
  const t1 = await newToken(), n1 = await checkNonce(await makeNonce(SECRET, NOW), SECRET, NOW);
  if (!n1.ok) throw new Error("nonce");
  expect(await plain.signIn(t1.hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  const pending: P[] = [], trace: string[] = [];
  const step = async (actor: string, op?: string) => {
    for (let k = 0; k < 200; k++) {
      await tick();
      const i = pending.findIndex((p) => p.actor === actor);
      if (i >= 0) { const p = pending[i]!; if (op && !p.op.endsWith(op)) throw new Error(`${actor} is at ${p.op}, not ${op}`); pending.splice(i, 1); trace.push(`${actor}: ${p.op}`); p.go(); return p.op; }
    }
    throw new Error(`${actor} has no pending call`);
  };
  const nsR = gated(fake, "R", pending), nsD = gated(fake, "D", pending), nsS = gated(fake, "S", pending);
  const hook = createDodoWebhook({ secret: () => WH_SECRET, products: () => ({ pdt_month: "pro" }), reportIds: () => ["pdt_report"],
    ledger: new DurableDodoLedger(nsS, () => NOW), links: new DurableLinkBook(nsS), ...storeHooks(new DurableStore(nsS, () => NOW), () => SECRET), now: () => NOW });
  const ev = { business_id: "bus_1", type: "subscription.active", timestamp: new Date(NOW - 500).toISOString(),
    data: { payload_type: "Subscription", subscription_id: "sub_1", product_id: "pdt_month", status: "active", customer: { customer_id: "cus_1", email: "a@x" },
      metadata: { companion_user_id: OWNER_ID }, next_billing_date: new Date(NOW + 30 * DAY).toISOString() } };
  const body = JSON.stringify(await withOwnerSig(ev as Record<string, unknown>, SECRET));
  const headers = await signDodoForTest("msg_s", body, WH_SECRET, Math.floor(NOW / 1000));

  const R = new DurableStore(nsR, () => NOW).signIn((await newToken()).hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key });
  await step("R", "dir.deletedGet");                 // R reads no deleted line yet
  const S = hook(new Request("https://api.example/webhooks/dodo", { method: "POST", headers, body })).then(async (r) => `${r.status} ${await r.text()}`);
  // S: claim, its "is this owner deleted?" check (no line yet), the link it learns, the subscription's last time.
  const peek = async (actor: string) => { for (let k = 0; k < 200; k++) { await tick(); const p = pending.find((x) => x.actor === actor); if (p) return p.op; } return null; };
  while ((await peek("S")) !== `owner:${OWNER_ID} owner.applySub`) await step("S");
  // D runs whole: line, wipe, list, forgetting.
  const Dp = new DurableStore(nsD, () => NOW).deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash });
  let done = false; Dp.then(() => { done = true; });
  while (!done) { await tick(); if (pending.some((p) => p.actor === "D")) await step("D"); }
  expect(await Dp).toEqual({ ok: true, leftovers: 0 });
  await step("S", "owner.applySub");                 // the subscription reaches the wiped owner: its tombstone refuses it
  await step("R", "owner.signIn");                   // the replay writes its token and email back (its nonce was wiped)
  // Tombstone round: the refusal is final, so S answers as a deleted account's at once: its link is forgotten and its
  // refund line kept, whatever the replay does meanwhile.
  await step("S", "pay.forget");
  const drive = async <T>(actor: string, p: Promise<T>): Promise<T> => {
    for (;;) {
      await tick();
      if (!pending.some((x) => x.actor === actor)) { const v = await Promise.race([p, new Promise((r) => setTimeout(() => r("wait"), 50))]); if (v !== "wait") return v as T; continue; }
      await step(actor);
    }
  };
  const said = await drive("S", S);
  // R reads the late line, which holds its nonce: owner.lateLine refuses it and, with no token left, deletes every key.
  const replay = await drive("R", R);

  const obj = fake.storageOf(OWNER(OWNER_ID))!;
  const refunds = (await plain.refundsNeeded()).map((r) => r.id);
  const dump = JSON.stringify(fake.dump());
  console.log({ said, replay, ownerKeys: [...obj.data.keys()], refunds, listed: await plain.listOwnerIds(), googleIdKeptIn: dump.includes(OWNER_ID) ? dump.slice(Math.max(0, dump.indexOf(OWNER_ID) - 120), dump.indexOf(OWNER_ID) + 30) : null });
  console.log(trace.join("\n"));
  expect(said).toBe('200 {"outcome":"ignored"}');
  expect(replay).toBe(false);
  expect([...obj.data.keys()]).toEqual(["tomb"]);
  // Money is never lost: the live subscription is on the owner, or there is a refund line for it.
  expect(refunds.includes("sub_1") || JSON.stringify(obj.data.get("billing") ?? null).includes("sub_1")).toBe(true);
  // No Google id kept for a deleted account.
  expect(dump.includes(OWNER_ID)).toBe(false);
});
