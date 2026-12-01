// Security audit run 2, finding 4, final round (20 Nov 2026). A sign in on device 2 is held between owner.signIn and its second
// line read. Meanwhile a delete on device 1 writes its line (holding device 2's nonce) and its wipe is refused as busy (a
// request started in between). The request then books more spend, and device 1 signs out. When the sign in goes on,
// owner.lateLine used to find its nonce in the line and no other token, and emptied the whole owner: spend booked after the
// line was lost. Now the refusal takes off only this sign in's token.
import { expect, test } from "bun:test";
import { DurableStore, OWNER, type NamespaceLike } from "../src/store-do.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { FakeNamespace } from "./fake-do.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0);
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const OWNER_ID = "google:109876543210";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
async function nonceIds(at: number) { const n = await checkNonce(await makeNonce(SECRET, at), SECRET, NOW); if (!n.ok) throw new Error("nonce"); return n; }
/** Holds the nth call of an op (1 based). */
function heldNth(fake: FakeNamespace, op: string, nth: number) {
  let release!: () => void; const gate = new Promise<void>((r) => (release = r));
  let reached!: () => void; const atGate = new Promise<void>((r) => (reached = r));
  let n = 0;
  const ns = { idFromName: (x: string) => fake.idFromName(x), get: (id: unknown) => ({ fetch: async (input: string, init?: RequestInit) => {
    if (new URL(input).pathname.slice(1) === op && ++n === nth) { reached(); await gate; }
    return fake.get(id as never).fetch(input, init);
  } }) } as unknown as NamespaceLike;
  return { ns, release, atGate };
}
const rec = (usd: number, at: number) => ({ userId: OWNER_ID, model: "claude-sonnet-4-5", usd, at, complete: true,
  usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, web_search_requests: 0 } });

test("F4 final: a sign in refused by the line of a refused delete takes off only its own token, and no spend is lost", async () => {
  const fake = new FakeNamespace(), plain = new DurableStore(fake, () => NOW);
  const key = await deletedKey(OWNER_ID, SECRET);
  const t1 = await newToken(), n1 = await nonceIds(NOW);
  expect(await plain.signIn(t1.hash, FREE, { email: "victim@example.com", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  // Spend X = 0.05 booked.
  expect((await plain.start(OWNER_ID, { max: 4, usd: 0, now: NOW, limits: null, id: "r0", hash: t1.hash } as never)).ok).toBe(true);
  await plain.finish(OWNER_ID, { id: "r0", now: NOW, record: rec(0.05, NOW) } as never);
  // 1. Device 2 signs in (fresh nonce n2): reads no line, owner.signIn lands, held before its second line read.
  const hs = heldNth(fake, "dir.deletedGet", 2), sStore = new DurableStore(hs.ns, () => NOW);
  const t2 = await newToken(), n2 = await nonceIds(NOW + 1);
  const s = sStore.signIn(t2.hash, FREE, { email: "victim@example.com", nonceId: n2.id, nonceUntil: n2.until, now: NOW, deletedKey: key });
  await hs.atGate;
  // 2. Device 1 deletes: line L (spend 0.05, nonces n1 and n2) written, held before its wipe.
  const hd = heldNth(fake, "owner.wipe", 1), dStore = new DurableStore(hd.ns, () => NOW);
  const d = dStore.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash });
  await hd.atGate;
  // 3. A request from device 1 starts, so the wipe is refused as busy. The delete answers busy; nothing is deleted.
  expect((await plain.start(OWNER_ID, { max: 4, usd: 0, now: NOW + 2, limits: null, id: "r1", hash: t1.hash } as never)).ok).toBe(true);
  hd.release();
  const dr = await d;
  console.log("delete answer:", JSON.stringify(dr));
  expect(dr.ok).toBe(false);
  // 4. The request ends and books 0.30 more. Device 1 signs out.
  await plain.finish(OWNER_ID, { id: "r1", now: NOW + 3, record: rec(0.30, NOW + 3) } as never);
  expect(await plain.dropToken(t1.hash)).toBe(true);
  const before = await plain.spent(OWNER_ID, NOW + 4);
  console.log("spent before the held sign in goes on:", JSON.stringify(before), "owner keys:", [...fake.storageOf(OWNER(OWNER_ID))!.data.keys()]);
  // 5. The held sign in goes on: its second read finds L, which holds n2; owner.lateLine refuses it and empties the owner.
  hs.release();
  expect(await s).toBe(false);
  expect([...fake.storageOf(OWNER(OWNER_ID))!.data.keys()]).toContain("rec:000000000002");
  // 6. The person signs in again with a fresh nonce.
  const t3 = await newToken(), n3 = await nonceIds(NOW + 5);
  expect(await plain.signIn(t3.hash, FREE, { email: "victim@example.com", nonceId: n3.id, nonceUntil: n3.until, now: NOW + 5, deletedKey: key })).toBe(true);
  const after = await plain.spent(OWNER_ID, NOW + 6);
  console.log("spent after signing in again:", JSON.stringify(after));
  // No spend may be lost: the day's spend was 0.35 before the sign in went on.
  expect(after.day).toBeCloseTo(before.day, 6);
});
