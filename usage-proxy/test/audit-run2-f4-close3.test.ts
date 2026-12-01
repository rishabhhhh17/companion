// Security audit run 2, finding 4, close round 3 (20 Nov 2026). A fresh sign in on a second device races a delete on the
// first. Its second read of the deleted line goes stale while the delete retries its wipe, so owner.lateLine used to write
// nonces and carry onto the owner the delete had just emptied, then the sign in was refused. A finished delete must always
// leave the owner's object empty.
import { expect, test } from "bun:test";
import { DurableStore, OWNER, type NamespaceLike } from "../src/store-do.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { FakeNamespace, besideTomb } from "./fake-do.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0);
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const OWNER_ID = "google:109876543210";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
async function nonceIds(at: number) { const n = await checkNonce(await makeNonce(SECRET, at), SECRET, NOW); if (!n.ok) throw new Error("nonce"); return n; }
function heldOnce(fake: FakeNamespace, ops: string[]) {
  const gates = new Map(ops.map((op): [string, { gate: Promise<void>; release: () => void; reached: () => void; atGate: Promise<void>; used: boolean }] => {
    let release!: () => void; const gate = new Promise<void>((r) => (release = r));
    let reached!: () => void; const atGate = new Promise<void>((r) => (reached = r));
    return [op, { gate, release, reached, atGate, used: false }];
  }));
  const ns = { idFromName: (n: string) => fake.idFromName(n), get: (id: unknown) => ({ fetch: async (input: string, init?: RequestInit) => {
    const g = gates.get(new URL(input).pathname.slice(1));
    if (g && !g.used) { g.used = true; g.reached(); await g.gate; }
    return fake.get(id as never).fetch(input, init);
  } }) } as unknown as NamespaceLike;
  return { ns, at: (op: string) => gates.get(op)! };
}

test("F4 close 3: a sign in whose second line read went stale writes nothing onto the wiped owner", async () => {
  const fake = new FakeNamespace(), plain = new DurableStore(fake, () => NOW);
  const key = await deletedKey(OWNER_ID, SECRET);
  const t1 = await newToken(), n1 = await nonceIds(NOW);
  expect(await plain.signIn(t1.hash, FREE, { email: "victim@example.com", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  const hd = heldOnce(fake, ["dir.deletedPut", "owner.wipe"]), hs = heldOnce(fake, ["owner.signIn", "owner.lateLine"]);
  const dStore = new DurableStore(hd.ns, () => NOW), sStore = new DurableStore(hs.ns, () => NOW);
  // 1. The delete reads its line (no n2 yet) and is held before writing it.
  const d = dStore.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash });
  await hd.at("dir.deletedPut").atGate;
  // 2. A sign in from the person's other device (fresh nonce n2) reads no line, and is held before owner.signIn.
  const n2 = await nonceIds(NOW + 1);
  const s = sStore.signIn((await newToken()).hash, FREE, { email: "victim@example.com", nonceId: n2.id, nonceUntil: n2.until, now: NOW, deletedKey: key });
  await hs.at("owner.signIn").atGate;
  // 3. The delete writes line L (no n2) and is held before its first wipe.
  hd.at("dir.deletedPut").release();
  await hd.at("owner.wipe").atGate;
  // 4. The sign in lands on the owner (not wiped yet), reads L as its late line, and is held before owner.lateLine.
  hs.at("owner.signIn").release();
  await hs.at("owner.lateLine").atGate;
  // 5. The wipe sees n2 ("changed"), writes L' with n2, wipes, and settles. The delete finishes.
  hd.at("owner.wipe").release();
  expect((await d).ok).toBe(true);
  expect(besideTomb(fake.storageOf(OWNER(OWNER_ID)))).toEqual([]);
  // 6. The sign in settles the stale L on the wiped owner, then finds its token gone and is refused.
  hs.at("owner.lateLine").release();
  expect(await s).toBe(false);
  // The delete's promise: the deleted owner's object is empty. Read straight from storage first (owner.present, which
  // isDeletedOwner calls, would clear what was left and hide it).
  expect(besideTomb(fake.storageOf(OWNER(OWNER_ID)))).toEqual([]);
  expect(await plain.isDeletedOwner(OWNER_ID, key, NOW + 1)).toBe(true);
  expect(await plain.listOwnerIds()).toEqual([]);
});
