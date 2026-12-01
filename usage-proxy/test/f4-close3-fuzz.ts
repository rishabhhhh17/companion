// Security audit run 2, finding 4, close round 3 (20 Nov 2026): random orderings of replays (R), fresh sign ins (F) and
// deletes (D), one Durable Object call let through at a time. Shared by the quick suite test and the full .slow run.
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
export const SHAPES = ["RD", "DR", "RRD", "RDR", "RFD", "FRD", "RDF", "RRDF", "RDD"];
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

async function scenario(seed: number, shape: string) {
  const fake = new FakeNamespace(), plain = new DurableStore(fake, () => NOW);
  const key = await deletedKey(OWNER_ID, SECRET);
  const t1 = await newToken(), n1 = await nonceIds();
  expect(await plain.signIn(t1.hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key })).toBe(true);
  const sch = scheduled(fake, rng(seed));
  const mk = () => new DurableStore(sch.ns, () => NOW);
  const ps: Promise<unknown>[] = [];
  const replay = async () => mk().signIn((await newToken()).hash, FREE, { email: "a@x", nonceId: n1.id, nonceUntil: n1.until, now: NOW, deletedKey: key });
  for (const c of shape) {
    if (c === "R") ps.push(replay());
    if (c === "D") ps.push(mk().deleteAccount(OWNER_ID, { key, now: NOW, hash: t1.hash }));
    if (c === "F") { const n = await nonceIds(); ps.push((async () => mk().signIn((await newToken()).hash, FREE, { email: "b@x", nonceId: n.id, nonceUntil: n.until, now: NOW, deletedKey: key }))()); }
  }
  await sch.run(ps);
  const results = await Promise.allSettled(ps);
  // Read straight from storage: owner.present clears an owner it finds not present, which would hide what was left.
  const obj = fake.storageOf(OWNER(OWNER_ID))!;
  const present = obj.data.has("email") || ((obj.data.get("tokens") as unknown[] | undefined) ?? []).length > 0;
  const dump = JSON.stringify(fake.dump());
  const listed = (await plain.listOwnerIds()).includes(OWNER_ID);
  const problems: string[] = [];
  if (present !== listed) problems.push(`present=${present} listed=${listed}`);
  if (!present && besideTomb(obj).length) problems.push(`owner not present but holds ${besideTomb(obj)}`);
  if (!present && dump.includes(OWNER_ID)) problems.push(`Google id still in storage: ${dump.slice(0, 400)}`);
  if (!present && dump.includes("a@x")) problems.push("email kept");
  // A replayed nonce never gets in.
  shape.split("").forEach((c, i) => { const r = results[i]!; if (c === "R" && r.status === "fulfilled" && r.value === true) problems.push("replay succeeded"); });
  return { problems, results: results.map((r) => r.status === "fulfilled" ? JSON.stringify(r.value) : "err:" + (r.reason as Error).message) };
}

/** One test per shape, `seeds` random orderings each. */
export function fuzzShapes(seeds: number, label: string) {
  for (const shape of SHAPES) {
    test(`F4 close 3 ${label}: ${shape}, ${seeds} orderings`, async () => {
      const bad: string[] = [];
      for (let seed = 1; seed <= seeds; seed++) {
        const r = await scenario(seed * 7919 + shape.length, shape);
        if (r.problems.length) bad.push(`seed ${seed}: ${r.problems.join("; ")} results=${r.results.join(",")}`);
      }
      expect(bad).toEqual([]);
    }, 600_000);
  }
}
