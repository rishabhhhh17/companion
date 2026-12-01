// A small fake of the Durable Object API that store-do.ts uses: a namespace that makes one object per name, and storage whose
// every call yields first, the way a real call can let other work run in between. Each object is kept, so two "server
// instances" (two DurableStore values) on one namespace share the same objects, as they would on Cloudflare.
import { createHash } from "node:crypto";
import { StoreObject, type NamespaceLike, type StorageLike } from "../src/store-do.ts";

const yieldNow = () => new Promise<void>((r) => setTimeout(r, 0));
const copy = <T>(v: T): T => (v === undefined ? v : structuredClone(v));

export class FakeStorage implements StorageLike {
  data = new Map<string, unknown>();
  calls = 0;
  /** Rows written: every put and delete (M116: GET /v1/me and the nonce route must write none). */
  writes = 0;
  /** M116 step 3: rows written as Cloudflare counts them: each key in a put, and each key a delete names. */
  rows = 0;
  async get<T>(key: string) { this.calls++; await yieldNow(); return copy(this.data.get(key)) as T | undefined; }
  async put(entries: Record<string, unknown>) { this.calls++; this.writes++; this.rows += Object.keys(entries).length; await yieldNow(); for (const [k, v] of Object.entries(entries)) this.data.set(k, copy(v)); }
  async delete(keys: string[]) { if (keys.length > 128) throw new Error("Cloudflare takes at most 128 keys in one delete"); this.calls++; this.writes++; this.rows += keys.length; await yieldNow(); let n = 0; for (const k of keys) if (this.data.delete(k)) n++; return n; }
  /** As Cloudflare's list: keys in order, `reverse` from the end, at most `limit`, only keys after `startAfter`. */
  async list<T>(o: { prefix: string; reverse?: boolean; limit?: number; startAfter?: string }) {
    this.calls++; await yieldNow();
    let all = [...this.data].filter(([k]) => k.startsWith(o.prefix) && (o.startAfter === undefined || k > o.startAfter)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    if (o.reverse) all = all.reverse();
    if (o.limit !== undefined) all = all.slice(0, o.limit);
    return new Map(all.map(([k, v]) => [k, copy(v) as T]));
  }
}

export class FakeNamespace implements NamespaceLike<{ name: string }> {
  objects = new Map<string, { obj: StoreObject; storage: FakeStorage }>();
  /** Every call in order: the object's name and the step (never its arguments). */
  log: string[] = [];
  idFromName(name: string) { return { name }; }
  get(id: { name: string }) {
    return {
      fetch: async (input: string, init?: RequestInit) => {
        const o = this.#object(id.name);
        this.log.push(`${id.name} ${new URL(input).pathname.slice(1)}`);
        return o.obj.fetch(new Request(input, init));
      },
    };
  }
  /** Everything every object holds, in a fixed order, for tests that check what is kept. An object that holds nothing is left
   *  out: on Cloudflare an object with no stored data keeps nothing. Audit run 2, finding 4, tombstone round: an owner object
   *  is labelled by a one way id made from its name, as Cloudflare finds it (idFromName), never by the name itself, because
   *  the name is never stored. So a deleted owner's tombstone is seen as what it is, one key under an id, and a Google id in
   *  any stored key or value is still caught. */
  dump() {
    const label = (name: string) => (name.startsWith("owner:") ? `owner#${createHash("sha256").update(name).digest("hex").slice(0, 32)}` : name);
    return [...this.objects].filter(([, o]) => o.storage.data.size > 0).map(([name, o]): [string, unknown[]] => [label(name), [...o.storage.data].sort(([a], [b]) => (a < b ? -1 : 1))]).sort(([a], [b]) => (a < b ? -1 : 1));
  }
  storageOf(name: string) { return this.objects.get(name)?.storage; }
  /** The object's storage, made now if it does not exist yet (for a test that writes a starting state). */
  storageFor(name: string) { return this.#object(name).storage; }
  #object(name: string) {
    let o = this.objects.get(name);
    if (!o) { const storage = new FakeStorage(); o = { obj: new StoreObject({ storage }), storage }; this.objects.set(name, o); }
    return o;
  }
}

/** Audit run 2, finding 4, tombstone round: what an owner object holds besides the tombstone a finished delete leaves in it
 *  (store-do.ts TOMB). A deleted owner's object holds nothing else. */
export const besideTomb = (st: { data: Map<string, unknown> } | undefined): string[] => [...(st?.data.keys() ?? [])].filter((k) => k !== "tomb");
