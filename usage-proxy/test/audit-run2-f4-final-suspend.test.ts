// Security audit run 2, finding 4, final round (20 Nov 2026): after a finished delete the owner is empty, unlisted and counted
// deleted. The operator's suspend reads the owner list and the suspension flag, then suspends, in separate steps. A delete that
// ran whole in between was followed by owner.suspend writing onto the wiped owner (the in memory store kept the flag), and the
// log kept the raw Google id, so a later fresh sign in was refused as paused. Now a suspend finds nobody and changes nothing.
import { expect, test } from "bun:test";
import { MemoryStore, type Store } from "../src/store.ts";
import { DurableStore, OWNER } from "../src/store-do.ts";
import { deletedKey } from "../src/deleted.ts";
import { checkNonce, makeNonce } from "../src/nonce.ts";
import { newToken } from "../src/tokens.ts";
import { runOperator } from "../src/operator.ts";
import { FakeNamespace } from "./fake-do.ts";

const NOW = Date.UTC(2026, 10, 19, 9, 0, 0);
const SECRET = "founder-test-user-id-secret-0123456789abcdef";
const OWNER_ID = "google:109876543210";
const FREE = { id: OWNER_ID, plan: "free", status: "active" } as const;
async function nonceIds(at: number) { const n = await checkNonce(await makeNonce(SECRET, at), SECRET, NOW); if (!n.ok) throw new Error("nonce"); return n; }

for (const kind of ["memory", "durable"] as const) {
  test(`F4 final (${kind}): an operator suspend racing a finished delete changes nothing and logs nothing`, async () => {
    const fake = new FakeNamespace();
    const store: Store = kind === "memory" ? new MemoryStore() : new DurableStore(fake, () => NOW);
    const key = await deletedKey(OWNER_ID, SECRET);
    const t1 = await newToken(), n1 = await nonceIds(NOW);
    expect(await store.signIn(t1.hash, FREE, { email: "victim@example.com", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
    // The operator's run: it reads the list and the flag, and just before its suspend lands, the person's delete runs whole.
    let deleted: unknown;
    const racing = new Proxy(store, { get(t, p, r) {
      if (p === "suspendOwner") return async (id: string, info: { at: number; caseId?: string }) => {
        deleted = await store.deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash });
        return t.suspendOwner(id, info);
      };
      const v = Reflect.get(t, p, r); return typeof v === "function" ? v.bind(t) : v;
    } });
    const out = await runOperator(["--owner", OWNER_ID, "--apply", "--case", "C1"], { METADATA_USER_ID_SECRET: SECRET }, racing, () => NOW);
    console.log(kind, "delete:", JSON.stringify(deleted), "operator:", out.lines.join(" | "));
    expect((deleted as { ok: boolean }).ok).toBe(true);
    expect(out.code).toBe(1);
    expect(out.lines.join(" ")).toMatch(/was deleted/);
    const logs = await store.suspensions();
    const ownerKeys = kind === "durable" ? [...fake.storageOf(OWNER(OWNER_ID))!.data.keys()] : null;
    console.log(kind, "owner keys after:", JSON.stringify(ownerKeys), "isSuspended:", await store.isSuspended(OWNER_ID), "logs:", JSON.stringify(logs));
    // The person comes back later with a fresh sign in: refused as paused, on a deleted account.
    const t2 = await newToken(), n2 = await nonceIds(NOW + 5);
    const { issueSignInToken } = await import("../src/accounts.ts");
    const back = await issueSignInToken(store, OWNER_ID, "free", { email: "victim@example.com", nonceId: n2.id, nonceUntil: n2.until, now: NOW + 5, deletedKey: key });
    console.log(kind, "fresh sign in after delete:", JSON.stringify(back.ok ? { ok: true } : back));
    console.log(kind, "listed:", JSON.stringify(await store.listOwnerIds()), "logs now:", JSON.stringify(await store.suspensions()));
    expect(back.ok).toBe(true);
    // The invariant: a finished delete leaves nothing that names the owner.
    if (ownerKeys) expect(ownerKeys).toEqual(["tomb"]);
    expect(logs.some((l) => l.ownerId === OWNER_ID)).toBe(false);
    expect(await store.isSuspended(OWNER_ID)).toBe(false);
  });
}
