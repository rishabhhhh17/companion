// Security audit run 2, finding 4, tombstone round, fix round 4 (20 Nov 2026), from re-attack round 3: the in memory store
// awaited its tombstone check and then wrote, which left one microtask between the check and the write. A delete whose own
// digest resolved at the same moment ran whole in that gap, and the write landed on the deleted owner. Every writer now takes
// the tag first, then checks and writes in one synchronous step: the write either lands before the delete (which then sees
// it: a live subscription refuses the delete) or is refused.
import { expect, test } from "bun:test";
import { MemoryStore, type Store } from "../src/store.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0);
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const OWNER_ID = "google:109876543210", OTHER = "google:555";
let seq = 0;
async function nonceAt(at: number) { const n = await checkNonce(await makeNonce(SECRET, at + (seq++)), SECRET, at); if (!n.ok) throw new Error("nonce"); return n; }
async function signedIn(s: Store, id: string, at = NOW) {
  const t = await newToken(), n = await nonceAt(at), key = await deletedKey(id, SECRET);
  expect(await s.signIn(t.hash, { id, plan: "free", status: "active" }, { email: `${id}@x`, nonceId: n.id, nonceUntil: n.until, now: at, deletedKey: key })).toBe(true);
  return { t, key };
}
const tick = () => new Promise((r) => setImmediate(r));

for (const kind of ["setOwnerPlan", "applySubscription", "hold"] as const) {
  test(`re-attack r3 (memory): ${kind} whose check passed one microtask before a delete still writes onto the deleted owner`, async () => {
    const s = new MemoryStore();
    const other = await signedIn(s, OTHER);
    expect((await s.deleteAccount(OTHER, { key: other.key, now: NOW, hash: other.t.hash })).ok).toBe(true);   // tombs not empty
    const { t, key } = await signedIn(s, OWNER_ID);
    const subtle = crypto.subtle, real = subtle.digest.bind(subtle), gates: (() => void)[] = [];
    (subtle as { digest: unknown }).digest = async (alg: AlgorithmIdentifier, data: BufferSource) => { const v = await real(alg, data); await new Promise<void>((r) => gates.push(r)); return v; };
    let w: Promise<unknown>, del: Promise<unknown>, deleted: { ok: boolean; why?: string } = { ok: false };
    try {
      const plan = { plan: "pro", status: "active", mode: "test" } as const;
      w = kind === "setOwnerPlan" ? s.setOwnerPlan(OWNER_ID, plan as never, NOW)
        : kind === "applySubscription" ? s.applySubscription(OWNER_ID, "sub_new", { status: "active", plan: "pro", customerId: "cus_1", customerMode: "test" } as never, NOW)
        : s.hold(OWNER_ID, 0.9, NOW, { dayUsd: 100, monthUsd: 100 } as never);
      while (!gates.length) await tick();
      del = s.deleteAccount(OWNER_ID, { key, now: NOW, hash: t.hash });   // the person presses delete
      while (gates.length < 2) await tick();
      // Both digests finish at the same moment (same tick): the writer's check first, then the delete's.
      gates.shift()!(); gates.shift()!();
      for (let i = 0; i < 20 && gates.length === 0; i++) await tick();
      while (gates.length) gates.shift()!();
      deleted = (await del) as typeof deleted;
      console.log(kind, "write ->", JSON.stringify(await w), " delete ->", JSON.stringify(deleted));
    } finally { (subtle as { digest: unknown }).digest = real; }
    const d = JSON.stringify(s.dump());
    console.log(kind, "dump after a finished delete holds the owner id:", d.includes(OWNER_ID));
    // Fresh sign in after the delete: what plan does the person get?
    const back = await signedIn(s, OWNER_ID, NOW + 1000);
    console.log(kind, "after a fresh sign in:", JSON.stringify(await s.userByTokenHash(back.t.hash)), "spent:", JSON.stringify(await s.spent(OWNER_ID, NOW + 1000)));
    if (deleted.ok) {
      expect(d).not.toContain(OWNER_ID);   // a finished delete leaves nothing that names the owner
      expect(await s.planOfOwner(OWNER_ID)).toBe("free");
    } else {
      // The write came first and the delete saw it: only a live subscription may refuse it, and the account stays whole.
      expect(kind).toBe("applySubscription");
      expect(deleted.why).toBe("live_sub");
      expect(d).toContain(OWNER_ID);
    }
  });
}
