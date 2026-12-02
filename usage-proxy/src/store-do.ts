// The real store (M99): Cloudflare Durable Objects. One object per owner holds everything about that person (their tokens, the
// suspension flag, today's and this month's spend, the requests running and what they hold, one small record per request, the
// plan a payment gave them). Each object does its read, check and write as one step, so two requests at once, even from two
// server instances, can never both pass on the same last cent. A few small objects hold what is not one person's: a token's
// owner (one object per token hash), the list of owners and the suspension log (`directory`), and the payment event ids and
// customer links (`payments`).
//
// Nothing here ever holds a request or reply body, a prompt, a token (only its hash), a key or a secret. What is kept is ids,
// dates, plan names, counts and dollars, as in the in memory store (store.ts), and the same tests pass against both.
//
// It needs nothing from Cloudflare at build time: the object talks through `fetch`, and the types below are the small part of the
// Durable Object API it uses, so the tests run it on a fake of that API (test/fake-do.ts) with Bun alone.
import { TEAM_OPS } from "./teams.ts";
import { budgetCheck, dayKey, fitHold, MINUTE_MS, monthKey, type Plan, type Spent } from "./plans.ts";
import { bestPlan, carriedFor, mergeCarry, chargeableSub, countsNow, keptSub, liveSubCount, shownPlan, usageSummary, type Account, type Billing, type Carry, type Deleted, type DodoMode, type FinishAsk, type OwnerPage, type OwnerUsage, type RefundNeeded, type Release, type ReportCredit, type ReportRemoved, type ReportUse, type SignIn, type StartAsk, type Started, type Store, type Sub, type SubChange, type SuspensionRecord, type UsageRecord, type User, type OwnerPlan, type RefusedEvent } from "./store.ts";
import type { DodoLedger, LinkBook } from "./dodo.ts";
import { LINK_DAYS, type LinkStore } from "./receipt-links.ts";
import { DELETED_PREFIX, deletedLineLive, deletedUntil, isDeletedMarker, mergeDeletedLines, type DeletedLine } from "./deleted.ts";

/** The part of Durable Object storage used here (the key value calls, on SQLite backed objects too). */
export interface StorageLike {
  get<T = unknown>(key: string): Promise<T | undefined>;
  put(entries: Record<string, unknown>): Promise<void>;
  delete(keys: string[]): Promise<number>;
  list<T = unknown>(options: { prefix: string; reverse?: boolean; limit?: number; startAfter?: string }): Promise<Map<string, T>>;
}
export type StateLike = { storage: StorageLike };
export type StubLike = { fetch(input: string, init?: RequestInit): Promise<Response> };
export interface NamespaceLike<Id = unknown> {
  idFromName(name: string): Id;
  get(id: Id): StubLike;
}

/** A running request's slot, and a hold, are let go by themselves after this long, so a server that stopped mid request (its
 *  instance went away before it could say it ended) cannot leave a person stuck at "too many at once" or short of budget for
 *  good. Longer than the longest answer the proxy allows (64,000 tokens at a slow stream is about 20 minutes). */
export const LEASE_MS = 30 * 60 * 1000;
/** Audit run 2, finding 6 (re-attack round 2): how long a request's hold keeps a delete refused as busy, past its lease. A client
 *  can keep a stream open past LEASE_MS, and a delete in that time let the stream book onto the wiped owner later. Held this
 *  long, a request whose server stopped before it could end (its hold is never let go) blocks a delete for a day, not for
 *  good. Whatever ends later still finds the deleted line counting its hold (deletedLineOf), and books nothing on the wiped
 *  object (owner.finish). */
export const HOLD_BUSY_MS = 24 * 3600 * 1000;
/** How long one small record per request is kept (counts and cost only). Older ones are dropped, at most once a day per
 *  person. M116: the day and month totals live in the newest record itself, so they go with the records. */
export const RECORD_KEEP_MS = 90 * 24 * 3600 * 1000;
/** The most sign ins kept per person (one token hash each). Past it the oldest go first, stopped ones before working ones, and a
 *  dropped token simply stops working (the person signs in again). */
export const MAX_TOKENS_KEPT = 50;
/** How long a payment event id is remembered (M116): 48 hours, because Dodo retries a delivery for about 37 hours, each time
 *  with a fresh signature and the same id (https://docs.dodopayments.com/developer-resources/webhooks). The in memory ledger
 *  keeps the same (dodo.ts). */
export const WEBHOOK_KEEP_MS = 48 * 3600 * 1000;
/** S13: the most teams one person may be in, so the list of them kept on the owner stays small. */
export const MAX_TEAMS_PER_OWNER = 20;
/** S13, S16: the owner's receipt links (id and when, so an account delete can delete them) and today's count, in one key. */
type Links = { day: string; n: number; ids: [string, number][] };

type Tok = { plan: string; status: User["status"] };
/** `id`: the request's own id, so a request that ends late lets go of only its own slot or hold, never another's of the same amount. */
type Lease = { at: number; usd: number; id?: string };
/** M116 step 3: an owner's running requests, their holds, the record count and the day of the last tidy, in one key, so starting
 *  a request writes one row and finishing it two (this key and its record). Rows written are what the free plan counts. */
/** `recent`: when this owner's last model requests started, within the last minute (S3), kept in the same row. */
type Live = { running: Lease[]; holds: Lease[]; seq: number; prunedOn?: string; recent?: number[] };
/** The day and month totals as of a record, carried by the record itself (the newest one is the one read). */
type Totals = { day: string; dayUsd: number; month: string; monthUsd: number };
type KeptRecord = UsageRecord & { totals: Totals };
/** M116 step 4: an owner's payments in one key: the Dodo customer id, each subscription's state, and the report credits by
 *  payment_id. Lists of pairs, not objects, so no id from Dodo can ever be read as an object's own machinery. */
type BillingRec = { customerId?: string; customerMode?: DodoMode; subs: [string, Sub][]; reports: [string, ReportCredit][] };
async function billingRec(s: StorageLike): Promise<BillingRec> {
  const b = await s.get<BillingRec>("billing");
  return { ...(b?.customerId ? { customerId: b.customerId, customerMode: b.customerMode ?? "test" } : {}), subs: b?.subs ?? [], reports: b?.reports ?? [] };
}
const pad = (n: number, w = 15) => String(Math.max(0, Math.floor(n))).padStart(w, "0");

/** One Durable Object. The Worker reaches it only through its binding; it is never on the public address. */
export class StoreObject {
  #chain: Promise<unknown> = Promise.resolve();
  constructor(private ctx: StateLike, _env?: unknown) {}

  /** One step at a time in this object: each call runs whole before the next starts, whatever it waits on. */
  #oneAtATime<T>(job: () => Promise<T>): Promise<T> {
    const mine = this.#chain.then(job);
    this.#chain = mine.catch(() => {});
    return mine;
  }

  async fetch(req: Request): Promise<Response> {
    const op = new URL(req.url).pathname.slice(1);
    let args: Record<string, unknown> = {};
    try { args = (await req.json()) as Record<string, unknown>; } catch { return new Response(JSON.stringify({ error: "unreadable" }), { status: 400 }); }
    const run = OPS[op];
    if (!run) return new Response(JSON.stringify({ error: "unknown" }), { status: 404 });
    try {
      const r = await this.#oneAtATime(() => run(this.ctx.storage, args));
      return new Response(JSON.stringify({ r: r ?? null }), { headers: { "content-type": "application/json" } });
    } catch {
      // never the error's text: it could carry something it should not
      return new Response(JSON.stringify({ error: "failed" }), { status: 500 });
    }
  }
}

// ---------- what each kind of object does ----------

type Op = (s: StorageLike, a: any) => Promise<unknown>;
const alive = (list: Lease[], now: number): Lease[] => list.filter((x) => now - x.at < LEASE_MS);
/** Audit run 2, finding 6 (lease re-attack): a hold is never dropped by the clock while its request may still be running. A
 *  stream a client keeps open past LEASE_MS used to lose its hold, so the next request passed the budget at zero spend, one
 *  more each 30 minutes. Now a hold goes only when its own request ends (owner.finish books the real cost in its place). Past
 *  the lease it counts as if booked at the moment it lapsed (for that day and month), so a request whose server stopped
 *  before it could end still counts its worst case, never nothing. It is kept while it counts in this month or a later one. */
const lapsedAt = (h: Lease) => h.at + LEASE_MS;
function heldNow(holds: Lease[], now: number): Spent {
  let day = 0, month = 0;
  const today = dayKey(now), thisMonth = monthKey(now);
  for (const h of holds) {
    if (now - h.at < LEASE_MS) { day += h.usd; month += h.usd; continue; }
    if (dayKey(lapsedAt(h)) === today) day += h.usd;
    if (monthKey(lapsedAt(h)) === thisMonth) month += h.usd;
  }
  return { day, month };
}
/** The holds still worth keeping: live ones, and lapsed ones that count in `now`'s month or a later one. Month keys are
 *  YYYY-MM, so comparing them as text compares them as dates. */
const keptHolds = (holds: Lease[], now: number): Lease[] => holds.filter((h) => now - h.at < LEASE_MS || monthKey(lapsedAt(h)) >= monthKey(now));
/** The most holds one owner may have at once. Only requests whose server stopped before they ended leave one past the lease,
 *  so reaching this means something is wrong: new requests are refused as busy rather than letting the list grow past what
 *  one stored value can hold. */
export const MAX_HOLDS = 200;
const without = (list: Lease[], id: string | undefined) => {
  const i = id ? list.findIndex((x) => x.id === id) : list.findIndex((x) => !x.id);
  return i < 0 ? list : [...list.slice(0, i), ...list.slice(i + 1)];
};

/** Is anyone here (an email or a token)? A deleted account's object holds only its tombstone. */
async function present(s: StorageLike): Promise<boolean> { return (await s.get("email")) !== undefined || (await ownerTokens(s)).length > 0; }
/** Audit run 2, finding 4, tombstone round: the key a finished delete leaves in the owner object, in the same call as the wipe.
 *  It holds only when (`at`) and each subscription's newest event time (fix round 3), never a name, an email, a customer or
 *  the owner's id, and it is never removed: a deleted line goes at its `until`, so a
 *  check that read only the line stopped finding the owner deleted weeks later. A Durable Object runs one call at a time, so a
 *  write that checks the tombstone in its own call can never lose to a delete. */
export const TOMB = "tomb";
/** `subs` (fix round 3): each subscription's newest event time when the account was deleted, by subscription id, and nothing
 *  else of the subscription. The wipe took them with it, so after a fresh sign in an older Dodo event for a subscription
 *  cancelled before the delete was no longer stale. owner.applySub and owner.lastAt read them. */
type Tomb = { at: number; subs?: [string, number][]; planAt?: number };
/** Fix round 4: `planAt` is the owner's plan time (the order of events with no subscription id) when the account was deleted,
 *  or of one refused since. The wipe took it with it, so after a fresh sign in an older unscoped event applied. */
/** The newest time this owner's tombstone keeps for one subscription, if any. */
async function tombSubAt(s: StorageLike, subId: string): Promise<number | undefined> { return (await s.get<Tomb>(TOMB))?.subs?.find(([id]) => id === subId)?.[1]; }
/** Fix round 4: a subscription event refused because the owner is deleted still tells us Dodo's order. Its time goes on the
 *  tombstone, in the call that refuses it, so an older event for that subscription stays stale after a fresh sign in. Only
 *  the time, by subscription id, as the delete keeps it. Nothing is written for an owner with no tombstone. */
async function raiseTombSub(s: StorageLike, subId: string | null, at: number): Promise<void> {
  const t = await s.get<Tomb>(TOMB);
  if (!t || !Number.isFinite(at)) return;
  if (subId === null) {   // an event with no subscription id: ordered by the plan time
    if ((t.planAt ?? -Infinity) >= at) return;
    await s.put({ [TOMB]: { ...t, planAt: at } satisfies Tomb });
    return;
  }
  const kept = new Map(t.subs ?? []);
  if ((kept.get(subId) ?? -Infinity) >= at) return;
  kept.set(subId, at);
  await s.put({ [TOMB]: { ...t, subs: [...kept] } satisfies Tomb });
}
/** Deleted: the tombstone is here and nobody is signed in. A fresh sign in brings the account back (M116 section 8: the
 *  deleted line carries the month's spend onto it); the tombstone stays, so the owner counts as deleted again the moment that
 *  sign in is taken back. Every call that writes to an owner, other than a sign in's own steps, asks this first, in the same
 *  call, and writes nothing when it is true. */
async function tombed(s: StorageLike): Promise<boolean> { return (await s.get<Tomb>(TOMB)) !== undefined && !(await present(s)); }
/** Close round 3: an owner with no email and no token holds nothing else either (a delete's promise), but its tombstone. */
async function clearIfAbsent(s: StorageLike): Promise<void> { const keys = (await allKeys(s)).filter((k) => k !== TOMB); if (keys.length) await deleteAll(s, keys); }
async function ownerTokens(s: StorageLike): Promise<[string, Tok][]> { return (await s.get<[string, Tok][]>("tokens")) ?? []; }
/** Final round: a sign in onto an owner with nobody in it, before its second read of the deleted line (owner.signIn). */
type Pending = [hash: string, tok: Tok, email: string];
async function pendingOf(s: StorageLike): Promise<Pending[]> { return (await s.get<Pending[]>("pending")) ?? []; }
async function liveOf(s: StorageLike): Promise<Live> {
  const l = await s.get<Live>("live");
  return { running: l?.running ?? [], holds: l?.holds ?? [], seq: l?.seq ?? 0, ...(l?.prunedOn ? { prunedOn: l.prunedOn } : {}), ...(l?.recent ? { recent: l.recent } : {}) };
}
async function newestRecord(s: StorageLike): Promise<KeptRecord | undefined> {
  for (const r of (await s.list<KeptRecord>({ prefix: "rec:", reverse: true, limit: 1 })).values()) return r;
  return undefined;
}
/** What is booked for `now`'s day and month, from the newest record's totals (nothing when they are for another day or month). */
const bookedFor = (t: Totals | undefined, now: number): Spent =>
  ({ day: t && t.day === dayKey(now) ? t.dayUsd : 0, month: t && t.month === monthKey(now) ? t.monthUsd : 0 });
async function spentNow(s: StorageLike, now: number, l?: Live): Promise<Spent> {
  const held = heldNow((l ?? (await liveOf(s))).holds, now);
  const booked = await bookedNow(s, now);
  return { day: booked.day + held.day, month: booked.month + held.month };
}
/** What is booked for `now`'s day and month: the newest record's totals, plus what a deleted account carried over (M116 step 5). */
async function bookedNow(s: StorageLike, now: number): Promise<Spent> {
  const booked = bookedFor((await newestRecord(s))?.totals, now), carried = carriedFor(await s.get<Carry>("carry"), now);
  return { day: booked.day + carried.day, month: booked.month + carried.month };
}
/** Audit run 2, finding 4 (re-attack round 1): the carry to write for a deleted line, merged with the one already kept
 *  (mergeCarry), or nothing when the owner still holds a record booked at or before the line's time: then the owner was not
 *  wiped (a wipe refused after the line was written), and the line already counts that record. Finding 6, re-attack round 2:
 *  records booked after the line do not stop the carry. Asking only whether any record existed let a request that ended
 *  after the wipe erase the day's and month's spend before it. Records are written in time order, so the oldest one kept
 *  says whether any is older than the line. */
async function carryWith(s: StorageLike, line: DeletedLine): Promise<{ carry?: Carry }> {
  if (await bookedBefore(s, line.at)) return {};
  return { carry: mergeCarry(await s.get<Carry>("carry"), line) };
}
async function bookedBefore(s: StorageLike, at: number): Promise<boolean> {
  for (const r of (await s.list<KeptRecord>({ prefix: "rec:", limit: 1 })).values()) return r.at <= at;
  return false;
}
/** Audit run 2, finding 4 (re-attack round 2): does the line `kept` (already in the directory) hold everything in `line`: the
 *  same day and month with at least as much spent, and each of its nonces until at least as late? */
function lineCovers(kept: DeletedLine, line: DeletedLine): boolean {
  const until = new Map(kept.nonces);
  return kept.day === line.day && kept.dayUsd >= line.dayUsd && kept.month === line.month && kept.monthUsd >= line.monthUsd
    && line.nonces.every(([id, u]) => (until.get(id) ?? -Infinity) >= u);
}
/** How many times a delete writes its line and tries the wipe again when the owner keeps changing in between. Past it the
 *  delete is refused as busy, and the owner keeps everything (the line written meanwhile does not count as deleted while the
 *  owner holds data, and a later delete merges into it). */
export const WIPE_TRIES = 5;
/** M116 step 5: why this owner's account cannot be deleted now, or null. `hash`: the asking token, which must still be on the
 *  owner (audit run 2, finding 2: a second delete sent at once finds it gone, and is refused before it writes a line). */
async function deleteRefusal(s: StorageLike, now: number, hash?: string, liveNow = false): Promise<Exclude<Deleted, { ok: true }>["why"] | null> {
  if (hash !== undefined && !(await ownerTokens(s)).some(([h]) => h === hash)) return "gone";
  if ((await s.get<boolean>("suspended")) === true) return "suspended";
  if ((await billingRec(s)).subs.some(([, x]) => chargeableSub(x, liveNow))) return "live_sub";
  const l = await liveOf(s);
  if (alive(l.running, now).length > 0) return "busy";
  // Finding 6, re-attack round 2: a request past its lease may still be streaming. Its hold stays until it ends, and so does
  // the refusal (for HOLD_BUSY_MS at most).
  if (l.holds.some((h) => h.id !== undefined && now - h.at < HOLD_BUSY_MS)) return "busy";
  return null;
}
/** The deleted line for this owner as of `now`: this day's and month's spend (holds too: a lapsed hold counts as spent, so
 *  deleting the account cannot wipe it), and the sign in nonces still good. */
async function deletedLineOf(s: StorageLike, now: number): Promise<DeletedLine> {
  const b = await spentNow(s, now);
  const nonces = ((await s.get<[string, number][]>("nonces")) ?? []).filter(([, until]) => until >= now);
  return { at: now, day: dayKey(now), dayUsd: b.day, month: monthKey(now), monthUsd: b.month, nonces, until: deletedUntil(now, nonces) };
}
/** M116 step 5 review: the deleted lines past their `until` go. Each line has an index key `dx:<until>:<key>`, in time order, so
 *  this reads only the lines that are due (and one more), never the whole list. */
async function pruneDeleted(s: StorageLike, now: number): Promise<void> {
  for (;;) {
    const batch = await s.list<string>({ prefix: "dx:", limit: DELETE_MAX / 2 });
    const due: string[] = [];
    let reachedLive = batch.size < DELETE_MAX / 2;
    for (const [k, key] of batch) { if (Number(k.slice(3, 18)) <= now) due.push(k, `del:${key}`); else { reachedLive = true; break; } }
    await deleteAll(s, due);
    if (reachedLive || due.length === 0) break;
  }
}
const deletedIndex = (until: number, key: string) => `dx:${pad(until)}:${key}`;
/** Every key an object holds, a batch at a time (for deleting an account's object whole). */
async function allKeys(s: StorageLike): Promise<string[]> { return [...(await s.list({ prefix: "" })).keys()]; }
/** Only these fields: counts, cost, model, time. Whatever else a caller passed is not kept. */
const keptFields = (r: UsageRecord): UsageRecord => ({ userId: r.userId, model: r.model, usd: r.usd, at: r.at, complete: r.complete, usage: {
  input_tokens: r.usage.input_tokens, output_tokens: r.usage.output_tokens, cache_read_input_tokens: r.usage.cache_read_input_tokens,
  cache_creation_input_tokens: r.usage.cache_creation_input_tokens, web_search_requests: r.usage.web_search_requests } });
/** The one new row a booking writes: the record with the day and month totals as of it. Old records are let go first, at
 *  most once a day (`l` is changed in place: its count and the day of the tidy; the caller writes it in the same put). */
async function booking(s: StorageLike, l: Live, r: UsageRecord): Promise<Record<string, unknown>> {
  const totals = nextTotals((await newestRecord(s))?.totals, r);
  await prune(s, l, r.at);
  l.seq += 1;
  return { [`rec:${pad(l.seq, 12)}`]: { ...keptFields(r), totals } };
}
/** The totals after booking `r` on top of the newest ones. Each record's time is taken in the Worker before the call, so two
 *  requests that end around midnight UTC can arrive in the other order: one stamped just before midnight can come after one
 *  stamped just after. The totals then never step back to the older day or month: the newer ones are carried forward, and the
 *  cost is added only where its day or month is the one being counted (an older day's cost still counts in the same month). */
export function nextTotals(t: Totals | undefined, r: UsageRecord): Totals {
  const day = dayKey(r.at), month = monthKey(r.at);
  if (!t) return { day, dayUsd: r.usd, month, monthUsd: r.usd };
  // The keys are YYYY-MM-DD and YYYY-MM, so comparing them as text compares them as dates.
  const d = day > t.day ? { day, dayUsd: r.usd } : day === t.day ? { day, dayUsd: t.dayUsd + r.usd } : { day: t.day, dayUsd: t.dayUsd };
  const m = month > t.month ? { month, monthUsd: r.usd } : month === t.month ? { month, monthUsd: t.monthUsd + r.usd } : { month: t.month, monthUsd: t.monthUsd };
  return { ...d, ...m };
}
/** What a token means now: a written status, the owner's plan from a payment, and the suspension flag over everything. */
function userOf(ownerId: string, t: Tok, plan: OwnerPlan | undefined, suspended: boolean): User {
  if (suspended) return { id: ownerId, plan: plan?.plan ?? t.plan, status: "suspended" };
  if (t.status === "revoked" || !plan) return { id: ownerId, plan: t.plan, status: t.status };
  return { id: ownerId, plan: plan.plan, status: plan.status, ...(plan.until !== undefined ? { planUntil: plan.until } : {}), ...(plan.renewsOn !== undefined ? { renewsOn: plan.renewsOn } : {}), planMode: plan.mode ?? "test" };
}
/** The owner's token list with one token added (or rewritten), and the hashes dropped past MAX_TOKENS_KEPT. */
function withToken(list: [string, Tok][], hash: string, tok: Tok): { list: [string, Tok][]; dropped: string[] } {
  list = [...list];
  const i = list.findIndex(([h]) => h === hash);
  if (i >= 0) list[i] = [hash, tok]; else list.push([hash, tok]);
  const dropped: string[] = [];
  while (list.length > MAX_TOKENS_KEPT) {
    const stopped = list.findIndex(([h, t]) => t.status === "revoked" && h !== hash);
    const j = stopped >= 0 ? stopped : list.findIndex(([h]) => h !== hash);
    dropped.push(list[j][0]);
    list = [...list.slice(0, j), ...list.slice(j + 1)];
  }
  return { list, dropped };
}

/** Deletes any number of keys, DELETE_MAX a call. */
async function deleteAll(s: StorageLike, keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += DELETE_MAX) await s.delete(keys.slice(i, i + DELETE_MAX));
}
/** How many old records one tidy reads and lets go of at a time. */
export const PRUNE_BATCH = 1000;
/** The most keys one storage delete takes on Cloudflare (https://developers.cloudflare.com/durable-objects/api/storage-api/). */
export const DELETE_MAX = 128;
/** Keeping as little as we can (RECORD_KEEP_MS): at most once a day per person, drop records past the keep time. Records are
 *  kept in the order they were booked, so the old ones are at the front. Deletes count as rows written, one per old record.
 *  It goes on, a batch at a time, until it reaches a record young enough to keep, so a person who books more than one batch a
 *  day still has nothing kept past the keep time. Deletes go DELETE_MAX keys a call, the most Cloudflare takes in one. */
async function prune(s: StorageLike, l: Live, now: number): Promise<void> {
  const today = dayKey(now);
  if (l.prunedOn === today) return;
  const cutoff = now - RECORD_KEEP_MS;
  for (;;) {
    const batch = await s.list<KeptRecord>({ prefix: "rec:", limit: PRUNE_BATCH });
    const old: string[] = [];
    let reachedKept = batch.size < PRUNE_BATCH;
    for (const [k, r] of batch) { if (r.at < cutoff) old.push(k); else { reachedKept = true; break; } }
    await deleteAll(s, old);
    if (reachedKept || old.length === 0) break;
  }
  l.prunedOn = today;
}

const OPS: Record<string, Op> = {
  // ---- team:<id> (M124, src/teams.ts) ----
  ...TEAM_OPS,
  // ---- owner:<id> ----
  // Returns the hashes dropped past MAX_TOKENS_KEPT, so their token objects can be cleared too.
  // Tombstone round: an operator's token for a deleted owner is refused (only a Google sign in brings an account back).
  "owner.addToken": async (s, a: { hash: string; tok: Tok }) => {
    if (await tombed(s)) return { deleted: true };
    const { list, dropped } = withToken(await ownerTokens(s), a.hash, a.tok);
    await s.put({ tokens: list });
    return dropped;
  },
  // M116 sign in: the nonce is checked and marked used, the email kept and the token added, in this one write. Used nonces
  // are kept only until they would have run out anyway.
  // M116 step 5: coming back after a delete (`line`, the kept deleted line): its nonces stay used, and its day and month spend
  // is carried over onto an owner that has booked nothing yet (carryWith: the larger amounts stay, so twice changes nothing).
  // Audit run 2, finding 4, final round: onto an owner with nobody in it (no email, no token), the token and email are kept
  // as pending, not yet as the owner's. Such an owner is new, or was wiped by a delete whose line this sign in may not have
  // read yet, and a wipe takes the used nonces with it, so a replayed old ID token passes the check above. Its token used to
  // make the wiped owner look present until owner.lateLine refused it, and a Dodo webhook checking the owner in that moment
  // took it for an account that came back: its subscription was answered "applied", then lost with the replay's refusal.
  // Pending, nobody is present, so any check in between finds the owner deleted (and clears it, the pending sign in too).
  // owner.lateLine makes the pending sign in the owner's only after the deleted line was read again.
  "owner.signIn": async (s, a: { hash: string; tok: Tok; email: string; nonce: { id: string; until: number }; now: number; line?: DeletedLine }) => {
    const kept = ((await s.get<[string, number][]>("nonces")) ?? []).filter(([, until]) => until >= a.now);
    const nonces = [...kept, ...(a.line?.nonces ?? []).filter(([id, until]) => until >= a.now && !kept.some(([k]) => k === id))];
    if (nonces.some(([id]) => id === a.nonce.id)) return { used: true, dropped: [] };
    const carry = a.line ? await carryWith(s, a.line) : {};
    const used = [...nonces, [a.nonce.id, a.nonce.until]];
    if (!(await present(s))) {
      const pending = [...(await pendingOf(s)).filter(([h]) => h !== a.hash), [a.hash, a.tok, a.email] as Pending].slice(-MAX_TOKENS_KEPT);
      await s.put({ pending, nonces: used, ...carry });
      return { used: false, dropped: [], pending: true };
    }
    const { list, dropped } = withToken(await ownerTokens(s), a.hash, a.tok);
    await s.put({ tokens: list, email: a.email, nonces: used, ...carry });
    return { used: false, dropped };
  },
  // Audit run 2, finding 4: the sign in's second step, after the deleted line was read again. `line`: a deleted line that
  // appeared while owner.signIn ran (a delete in between), when there is one. `pending`: owner.signIn kept this sign in as
  // pending (the owner had nobody in it).
  // A line that holds this sign in's nonce refuses it. Final round: only what this sign in wrote comes off (its pending entry,
  // or its token), never the rest of the owner. Emptying the whole owner used to lose spend booked after a delete that was
  // then refused (the line counts spend only up to when it was written), and billing a webhook wrote after a wipe. A pending
  // owner left with nobody in it is cleared: it was wiped before this sign in, and a check after any write on it finds it so.
  // Otherwise the line's nonces are kept as used and its spend carried (re-attack round 1: merged into a carry already taken
  // from an older line), and a pending sign in becomes the owner's.
  // Close round 3: a sign in whose token (or pending entry) is gone was wiped by a delete; it is refused, and nothing is
  // written onto the owner the delete emptied (any stray key is cleared), so a deleted owner's object stays empty.
  "owner.lateLine": async (s, a: { hash: string; nonceId: string; now: number; line?: DeletedLine; pending?: boolean }) => {
    const pend = await pendingOf(s), mine = a.pending ? pend.find(([h]) => h === a.hash) : undefined;
    const ownsToken = !a.pending && (await ownerTokens(s)).some(([h]) => h === a.hash);
    if (!mine && !ownsToken) { if (!(await present(s))) await clearIfAbsent(s); return { used: true, dropped: [] }; }
    const rest = pend.filter(([h]) => h !== a.hash);
    const restPending = async () => { if (rest.length) await s.put({ pending: rest }); else await s.delete(["pending"]); };
    const theirs = (a.line?.nonces ?? []).filter(([, until]) => until >= a.now);
    if (theirs.some(([id]) => id === a.nonceId)) {
      if (mine) { await restPending(); if (!(await present(s))) await clearIfAbsent(s); }
      else await s.put({ tokens: (await ownerTokens(s)).filter(([h]) => h !== a.hash) });
      return { used: true, dropped: [] };
    }
    const kept = ((await s.get<[string, number][]>("nonces")) ?? []).filter(([, until]) => until >= a.now);
    const nonces = [...kept, ...theirs.filter(([id]) => !kept.some(([k]) => k === id))];
    const carry = a.line ? await carryWith(s, a.line) : {};
    if (!mine) { await s.put({ nonces, ...carry }); return { used: false, dropped: [] }; }
    const { list, dropped } = withToken(await ownerTokens(s), a.hash, mine[1]);
    await restPending();
    await s.put({ nonces, ...carry, tokens: list, email: mine[2] });
    return { used: false, dropped };
  },
  // M116 step 5: is anyone here (an email or a token)? A deleted account's object holds nothing.
  // Audit run 2, finding 4 (re-attack): does this owner still hold this token? A delete's wipe takes every token off.
  // S13: the teams this owner is in, kept so an account delete can leave each one. Added before the team is joined or made.
  "owner.joinTeam": async (s, a: { teamId: string }) => {
    if (!(await present(s))) return false;
    const teams = (await s.get<string[]>("teams")) ?? [];
    // "had" or "added" (both truthy): a join that fails takes the id off again only when it was "added" here.
    if (teams.includes(a.teamId)) return "had";
    if (teams.length >= MAX_TEAMS_PER_OWNER) return false;
    await s.put({ teams: [...teams, a.teamId] });
    return "added";
  },
  "owner.leaveTeam": async (s, a: { teamId: string }) => {
    const teams = (await s.get<string[]>("teams")) ?? [];
    if (teams.includes(a.teamId)) await s.put({ teams: teams.filter((t) => t !== a.teamId) });
  },
  // S16: today's shared receipt count, across all this owner's teams, checked and raised in one row. False: over `max`.
  "owner.postMade": async (s, a: { now: number; max: number }) => {
    if (!(await present(s))) return false;
    const p = await s.get<{ day: string; n: number }>("posts"), day = dayKey(a.now), n = p?.day === day ? p.n : 0;
    if (n >= a.max) return false;
    await s.put({ posts: { day, n: n + 1 } });
    return true;
  },
  // S16: today's link count checked and raised, and the link's id kept (S13), in one step and one row. False: over `max`.
  "owner.linkMade": async (s, a: { id: string; now: number; max: number }) => {
    if (!(await present(s))) return false;
    const l = await s.get<Links>("links"), day = dayKey(a.now), n = l?.day === day ? l.n : 0;
    if (n >= a.max) return false;
    const ids = (l?.ids ?? []).filter(([, at]) => a.now - at < LINK_DAYS * 86_400_000);
    await s.put({ links: { day, n: n + 1, ids: [...ids, [a.id, a.now]] } satisfies Links });
    return true;
  },
  "owner.holdsToken": async (s, a: { hash: string }) => (await ownerTokens(s)).some(([h]) => h === a.hash),
  // Close round 3: an owner found not present is cleared of any key left on it. This runs in the owner list's settle (after a
  // sign in, an add or a delete for this owner) and in isDeletedOwner (once a deleted line is kept), so an owner not present
  // there was wiped, and whatever a late step left on it goes.
  "owner.present": async (s) => { if (await present(s)) return true; await clearIfAbsent(s); return false; },
  // Tombstone round: is this owner deleted, as of this call? The tombstone, or (for an owner wiped before tombstones were
  // written) the deleted line the caller read, and nobody signed in. An owner found deleted is cleared of any stray key.
  // Fix round 4: `refused`, the subscription event this check is for. When the owner is found deleted, its time goes on the
  // tombstone in this same call, so no fresh sign in can come between the refusal and the time it keeps.
  "owner.deleted": async (s, a: { line?: boolean; refused?: { subId: string | null; at: number } }) => {
    if (await present(s)) return false;
    if ((await s.get<Tomb>(TOMB)) === undefined && !a.line) return false;
    await clearIfAbsent(s);
    if (a.refused) await raiseTombSub(s, a.refused.subId, a.refused.at);
    return true;
  },
  // M116 step 5, POST /v1/report/use: the oldest unused credit, in one step.
  "owner.useReport": async (s, a: { now: number; useId?: string; liveNow?: boolean }): Promise<ReportUse> => {
    if (await tombed(s)) return { ok: false };
    const b = await billingRec(s), spendable = (c: ReportCredit) => c.state === "unused" && countsNow(c, a.liveNow === true);
    const unused = () => b.reports.filter(([, c]) => spendable(c)).length;
    // Audit run 2, finding 5 (re-attack round 2): a retry key answers yes again only for a credit that counts now. Once Dodo is
    // live, the key of a credit spent in test mode (a free test card) is not a yes; it is a new use, like any other.
    if (a.useId && b.reports.some(([, c]) => c.useId === a.useId && countsNow(c, a.liveNow === true))) return { ok: true, left: unused() };
    let pick: ReportCredit | undefined;
    for (const [, c] of b.reports) if (spendable(c) && (!pick || c.at < pick.at)) pick = c;
    if (!pick) return { ok: false };
    pick.state = "used"; pick.usedAt = a.now;
    if (a.useId) pick.useId = a.useId;
    await s.put({ billing: b });
    return { ok: true, left: unused() };
  },
  // M116 step 5, account delete, first step: reads only. The refusal, or the deleted line as of now.
  "owner.deleteInfo": async (s, a: { now: number; hash?: string; liveNow?: boolean }) => {
    const why = await deleteRefusal(s, a.now, a.hash, a.liveNow === true);
    return why ? { ok: false, why } : { ok: true, line: await deletedLineOf(s, a.now) };
  },
  // The second step: checked again, then everything the object holds is deleted. What other objects must forget comes back.
  // Audit run 2, finding 4 (re-attack round 2): `expect` is the line the delete already wrote to the directory. When the owner
  // changed since (more spend booked, a new sign in nonce), nothing is wiped and the line as of now comes back ("changed"), for
  // the delete to write it and try again. So the line in the directory always holds everything a wipe takes, before the wipe:
  // a sign in that lands on the wiped owner can never read a line short of the spend the wipe took.
  "owner.wipe": async (s, a: { now: number; hash?: string; liveNow?: boolean; expect?: DeletedLine }) => {
    const why = await deleteRefusal(s, a.now, a.hash, a.liveNow === true);
    if (why) return { ok: false, why };
    const line = await deletedLineOf(s, a.now), b = await billingRec(s);
    if (a.expect && !lineCovers(a.expect, line)) return { ok: false, why: "changed", line };
    const hashes = (await ownerTokens(s)).map(([h]) => h);
    const customerIds = [...new Set([b.customerId, ...b.subs.map(([, x]) => x.customerId)].filter((x): x is string => !!x))];
    const paymentIds = b.reports.map(([id]) => id);
    const teamIds = (await s.get<string[]>("teams")) ?? [], linkIds = ((await s.get<Links>("links"))?.ids ?? []).map(([id]) => id);
    // Tombstone round: everything goes but the tombstone, which is written (or moved to this delete's time) in this same call.
    // Fix round 3: the tombstone keeps each subscription's newest event time, merged with what an earlier delete kept.
    const was = await s.get<Tomb>(TOMB), kept = new Map(was?.subs ?? []);
    for (const [id, x] of b.subs) kept.set(id, Math.max(x.at, kept.get(id) ?? 0));
    // Fix round 4: the plan time too (events with no subscription id are ordered by it), merged with what an earlier delete kept.
    const planTimes = [was?.planAt, await s.get<number>("planAt")].filter((x): x is number => typeof x === "number");
    await deleteAll(s, (await allKeys(s)).filter((k) => k !== TOMB));
    await s.put({ [TOMB]: { at: a.now, ...(kept.size ? { subs: [...kept] } : {}), ...(planTimes.length ? { planAt: Math.max(...planTimes) } : {}) } satisfies Tomb });
    return { ok: true, line, hashes, customerIds, paymentIds, teamIds, linkIds };
  },
  // M116 step 5, the operator's `usage`: reads only.
  "owner.usage": async (s, a: { month: string; now: number; liveNow?: boolean }): Promise<OwnerUsage> => {
    let tokenPlan: string | null = null;
    for (const [, t] of await ownerTokens(s)) if (t.status !== "revoked") tokenPlan = t.plan;
    const records = [...(await s.list<KeptRecord>({ prefix: "rec:" })).values()].filter((r) => !(r as { seed?: boolean }).seed).map(keptFields);
    return {
      plan: shownPlan(await s.get<OwnerPlan>("plan"), tokenPlan, a.now, a.liveNow === true), email: (await s.get<string>("email")) ?? null,
      liveSubs: liveSubCount((await billingRec(s)).subs, a.now, a.liveNow === true), ...usageSummary(records, a.month, a.now),
    };
  },
  // M116 GET /v1/me: reads only.
  "owner.me": async (s, a: { ownerId: string; hash: string; now: number }): Promise<Account | null> => {
    const t = (await ownerTokens(s)).find(([h]) => h === a.hash);
    if (!t) return null;
    const user = userOf(a.ownerId, t[1], await s.get<OwnerPlan>("plan"), (await s.get<boolean>("suspended")) === true);
    return { user, spent: await spentNow(s, a.now), email: (await s.get<string>("email")) ?? null };
  },
  "owner.dropToken": async (s, a: { hash: string }) => {
    if (await tombed(s)) return false;
    const list = await ownerTokens(s), kept = list.filter(([h]) => h !== a.hash);
    if (kept.length === list.length) return false;
    await s.put({ tokens: kept });
    return true;
  },
  "owner.dropAll": async (s) => {
    if (await tombed(s)) return { hashes: [], stopped: 0 };
    const list = await ownerTokens(s);
    if (list.length) await s.delete(["tokens"]);
    return { hashes: list.map(([h]) => h), stopped: list.filter(([, t]) => t.status !== "revoked").length };
  },
  "owner.user": async (s, a: { ownerId: string; hash: string }) => {
    const t = (await ownerTokens(s)).find(([h]) => h === a.hash);
    return t ? userOf(a.ownerId, t[1], await s.get<OwnerPlan>("plan"), (await s.get<boolean>("suspended")) === true) : null;
  },
  // Audit run 2, finding 5 (re-attack round 2): the token plans alone, never the payment plan (Store.grantedPlanOf).
  "owner.grantedPlanOf": async (s) => {
    let plan: string | null = null;
    for (const [, t] of await ownerTokens(s)) if (t.status !== "revoked") plan = t.plan;   // the newest one wins
    return plan;
  },
  "owner.planOf": async (s) => {
    const paid = await s.get<OwnerPlan>("plan");
    if (paid) return paid.plan;
    let plan: string | null = null;
    for (const [, t] of await ownerTokens(s)) if (t.status !== "revoked") plan = t.plan;   // the newest one wins
    return plan;
  },
  "owner.isSuspended": async (s) => (await s.get<boolean>("suspended")) === true,
  // Final round: an owner with nobody in it (a delete ran whole after the operator found the owner) is not suspended: nothing
  // is written onto the owner the delete emptied, and `gone` tells the operator so (no log line names the owner either).
  // Tombstone round: a deleted owner is refused first, in this same call, however old the delete.
  "owner.suspend": async (s) => {
    if (await tombed(s)) return { tokensRevoked: 0, alreadySuspended: false, gone: true };
    if ((await s.get<boolean>("suspended")) === true) return { tokensRevoked: 0, alreadySuspended: true };
    if (!(await present(s))) { await clearIfAbsent(s); return { tokensRevoked: 0, alreadySuspended: false, gone: true }; }
    let tokensRevoked = 0;
    const list = (await ownerTokens(s)).map(([h, t]): [string, Tok] => { if (t.status === "revoked") return [h, t]; tokensRevoked++; return [h, { ...t, status: "revoked" }]; });
    await s.put({ tokens: list, suspended: true });
    return { tokensRevoked, alreadySuspended: false };
  },
  "owner.restore": async (s) => {
    if (await tombed(s) || (await s.get<boolean>("suspended")) !== true) return false;
    await s.delete(["suspended"]);
    return true;
  },
  "owner.setPlan": async (s, a: { plan: OwnerPlan; at?: number }) => {
    if (await tombed(s)) { if (a.at !== undefined) await raiseTombSub(s, null, a.at); return "deleted"; }   // fix round 4
    const last = await s.get<number>("planAt"), before = (await s.get<Tomb>(TOMB))?.planAt;
    if (a.at !== undefined && last !== undefined && a.at < last) return false;   // an older event than one already applied
    if (a.at !== undefined && before !== undefined && a.at < before) return false;   // fix round 4: or one from before a delete
    await s.put({ plan: a.plan, ...(a.at !== undefined ? { planAt: Math.max(a.at, last ?? 0) } : {}) });
    return true;
  },
  // Fix round 4: the webhook refused this subscription's event before any write, because the owner was already deleted.
  // Only a deleted owner's tombstone is raised; an owner someone signed back into keeps its order in owner.applySub.
  "owner.tombSub": async (s, a: { subId: string | null; at: number }) => {
    if (await tombed(s)) await raiseTombSub(s, a.subId, a.at);
  },
  // With a scope (a subscription id), the order is that subscription's own, kept by owner.applySub in the same write.
  "owner.lastAt": async (s, a: { scope?: string }) => {
    if (a.scope) {
      const here = (await billingRec(s)).subs.find(([id]) => id === a.scope)?.[1].at, before = await tombSubAt(s, a.scope);
      return here === undefined && before === undefined ? null : Math.max(here ?? 0, before ?? 0);
    }
    const here = await s.get<number>("planAt"), before = (await s.get<Tomb>(TOMB))?.planAt;   // fix round 4: and the tombstone's
    return here === undefined && before === undefined ? null : Math.max(here ?? -Infinity, before ?? -Infinity);
  },
  "owner.setLastAt": async (s, a: { ms: number; scope?: string }) => {
    if (a.scope || (await tombed(s))) return;   // owner.applySub already kept this subscription's time
    await s.put({ planAt: Math.max(a.ms, (await s.get<number>("planAt")) ?? 0) });
  },
  // M116 step 4: one subscription's state and the owner's plan (the best of their subscriptions), in one write.
  // Tombstone round: "deleted", and nothing written, for a deleted owner. The webhook takes that as final (dodo.ts).
  "owner.applySub": async (s, a: { subId: string; change: SubChange; at: number }) => {
    if (await tombed(s)) { await raiseTombSub(s, a.subId, a.at); return "deleted"; }   // fix round 4: the refusal keeps its time
    const b = await billingRec(s), i = b.subs.findIndex(([id]) => id === a.subId), before = await tombSubAt(s, a.subId);
    if ((i >= 0 && a.at < b.subs[i][1].at) || (before !== undefined && a.at < before)) return false;   // older than one applied before a delete too
    const sub = keptSub(a.change, a.at, i >= 0 ? b.subs[i][1] : undefined);
    if (i >= 0) b.subs[i] = [a.subId, sub]; else b.subs.push([a.subId, sub]);
    if (a.change.customerId) { b.customerId = a.change.customerId; b.customerMode = a.change.customerMode ?? "test"; }
    await s.put({ billing: b, plan: bestPlan(b.subs), planAt: Math.max(a.at, (await s.get<number>("planAt")) ?? 0) });
    return true;
  },
  "owner.billing": async (s): Promise<Billing> => {
    const b = await billingRec(s);
    return { email: (await s.get<string>("email")) ?? null, customerId: b.customerId ?? null, customerMode: b.customerId ? (b.customerMode ?? "test") : null, subs: b.subs, reports: b.reports };
  },
  "owner.saveCustomer": async (s, a: { customerId: string; mode?: DodoMode }) => {
    if (await tombed(s)) return "deleted";
    const b = await billingRec(s), mode = a.mode ?? "test";
    // A customer id saved for this Dodo mode is never replaced (audit run 2, finding 1): the first one stays, so a payment
    // event can never move the person's checkout and billing portal to someone else's Dodo customer.
    if (b.customerId && (b.customerMode ?? "test") === mode) return;
    await s.put({ billing: { ...b, customerId: a.customerId, customerMode: mode } });
  },
  // `removed`: the payment was refunded or lost in a dispute before it arrived. Its credit is kept as removed, never given.
  "owner.addReport": async (s, a: { paymentId: string; at: number; removed?: boolean; mode?: DodoMode }) => {
    if (await tombed(s)) return "deleted";
    const b = await billingRec(s);
    if (b.reports.some(([id]) => id === a.paymentId)) return "known";
    b.reports.push([a.paymentId, { at: a.at, state: a.removed ? "removed" : "unused", ...(a.mode ? { mode: a.mode } : {}) }]);
    await s.put({ billing: b });
    return a.removed ? "known" : "added";
  },
  "owner.removeReport": async (s, a: { paymentId: string; at: number }) => {
    if (await tombed(s)) return "unknown";   // the credit went with the account: nothing to take back, nothing written
    const b = await billingRec(s), c = b.reports.find(([id]) => id === a.paymentId)?.[1];
    if (!c) {
      // The payment's owner is known but its credit is not written yet (a refund between addReport's two steps): keep it as
      // removed now, so the credit that follows is "known" and never given.
      b.reports.push([a.paymentId, { at: a.at, state: "removed" }]);
      await s.put({ billing: b });
      return "unknown";
    }
    if (c.state !== "unused") return c.state === "used" ? "used" : "already";
    c.state = "removed";
    await s.put({ billing: b });
    return "removed";
  },
  "owner.spent": async (s, a: { now: number }) => spentNow(s, a.now),
  // M116 step 3: what the proxy uses. The budget check, the cap and the taking of the slot and hold, in one step and one row.
  // A refusal writes nothing.
  // Audit run 2, finding 4 (re-attack round 2): `hash`, the token the request was found by, must still be on the owner. The
  // proxy finds the user from the token first and starts later, so a delete can run whole in between; a start then would
  // take a request on the wiped object, with a spend of zero, and book onto it. It is refused ("gone": the person signs in
  // again), as is a start for a token signed out in between.
  // S2: a worst case past what is left is cut to the longest answer that fits (fitHold), and the new max_tokens comes back.
  // S3: at most `perMinute` starts a minute, counted in the same row (`recent`), so a refusal still writes nothing.
  "owner.start": async (s, a: StartAsk) => {
    if (await tombed(s) || (a.hash !== undefined && !(await ownerTokens(s)).some(([h]) => h === a.hash))) return { ok: false, why: "gone" };
    const l = await liveOf(s);
    const recent = (l.recent ?? []).filter((t) => a.now - t < MINUTE_MS);
    if (a.perMinute !== undefined && recent.length >= a.perMinute) return { ok: false, why: "rate", retryAfterMs: MINUTE_MS - (a.now - recent[0]) };
    let fit: { usd: number; maxTokens?: number } = { usd: a.usd };
    if (a.limits) {
      const spent = await spentNow(s, a.now, l);
      const f = budgetCheck(a.limits, spent, a.now, a.need ?? 0).ok ? fitHold(a.limits, spent, a) : null;
      if (!f) return { ok: false, why: "over", spent };
      fit = f;
    }
    const running = alive(l.running, a.now), holds = keptHolds(l.holds, a.now);
    if (running.length >= a.max || holds.length >= MAX_HOLDS) return { ok: false, why: "busy" };
    l.running = [...running, { at: a.now, usd: 0, id: a.id }];
    l.holds = holds;
    if (a.perMinute !== undefined) l.recent = [...recent, a.now];
    if (fit.usd > 0) l.holds.push({ at: a.now, usd: fit.usd, id: a.id });
    await s.put({ live: l });
    return fit.maxTokens !== undefined ? { ok: true, maxTokens: fit.maxTokens } : { ok: true };
  },
  // The slot and hold let go (only this request's own, by its id) and the record booked: one put, two rows.
  // Finding 6, re-attack round 2: a request that started before a delete and ends after the wipe finds an object with nobody
  // in it and no hold of its own. The deleted line already counts its hold (its worst case), so nothing is written: no
  // record with the owner id is kept after the delete, and no record can stand in for the line on the next sign in.
  "owner.finish": async (s, a: { id: string; now: number; record?: UsageRecord }) => {
    if (await tombed(s)) return;
    const l = await liveOf(s);
    const mine = (x: Lease) => x.id === a.id;
    if (!l.holds.some(mine) && !l.running.some(mine) && !(await present(s))) return;
    l.running = without(alive(l.running, a.now), a.id);
    l.holds = without(l.holds, a.id);
    const rec = a.record ? await booking(s, l, a.record) : {};
    await s.put({ live: l, ...rec });
  },
  // The check and the hold in one step: no other call to this object runs between them.
  "owner.hold": async (s, a: { usd: number; now: number; limits: Plan; id?: string }) => {
    if (await tombed(s)) return false;
    const l = await liveOf(s);
    if (!budgetCheck(a.limits, await spentNow(s, a.now, l), a.now).ok) return false;
    l.holds = [...keptHolds(l.holds, a.now), { at: a.now, usd: a.usd, ...(a.id ? { id: a.id } : {}) }];
    await s.put({ live: l });
    return true;
  },
  // Not pruned by time here: a hold is timed by the request's own clock (`hold`'s now), so it is pruned there and in `spent`.
  // With an id, only that hold goes, and nothing at all when it already ran out (a late end never takes another request's hold).
  "owner.unhold": async (s, a: { usd: number; id?: string }) => {
    if (await tombed(s)) return;
    const l = await liveOf(s), i = l.holds.findIndex((h) => (a.id ? h.id === a.id : h.usd === a.usd && !h.id));
    if (i < 0) return;
    l.holds.splice(i, 1);
    await s.put({ live: l });
  },
  "owner.begin": async (s, a: { max: number; now: number; id?: string }) => {
    if (await tombed(s)) return false;
    const l = await liveOf(s), running = alive(l.running, a.now);
    if (running.length >= a.max) return false;
    l.running = [...running, { at: a.now, usd: 0, ...(a.id ? { id: a.id } : {}) }];
    await s.put({ live: l });
    return true;
  },
  "owner.end": async (s, a: { now: number; id?: string }) => {
    if (await tombed(s)) return;
    const l = await liveOf(s);
    l.running = without(alive(l.running, a.now), a.id);
    await s.put({ live: l });
  },
  "owner.inFlight": async (s, a: { now: number }) => alive((await liveOf(s)).running, a.now).length,
  "owner.record": async (s, a: { r: UsageRecord }) => {
    if (await tombed(s)) return;
    const l = await liveOf(s), rec = await booking(s, l, a.r);
    await s.put({ live: l, ...rec });
  },
  "owner.records": async (s) => [...(await s.list<KeptRecord>({ prefix: "rec:" })).values()].map(keptFields),

  // ---- token:<hash> ----
  "token.get": async (s) => (await s.get<string>("owner")) ?? null,
  "token.set": async (s, a: { ownerId: string }) => {
    const was = await s.get<string>("owner");
    if (was !== undefined && was !== a.ownerId) return false;   // a token hash never moves to another person
    if (was === undefined) await s.put({ owner: a.ownerId });
    return true;
  },
  // Only the owner it was given: a hash is never cleared for someone else.
  "token.drop": async (s, a: { ownerId: string }) => { if ((await s.get<string>("owner")) === a.ownerId) await s.delete(["owner"]); },

  // ---- directory ----
  "dir.addOwner": async (s, a: { ownerId: string }) => {
    if ((await s.get<number>(`id:${a.ownerId}`)) !== undefined) return;
    const n = ((await s.get<number>("owners")) ?? 0) + 1;
    await s.put({ owners: n, [`id:${a.ownerId}`]: n, [`o:${pad(n, 12)}`]: a.ownerId });
  },
  "dir.owners": async (s) => [...(await s.list<string>({ prefix: "o:" })).values()],
  "dir.log": async (s, a: { rec: SuspensionRecord }) => {
    const n = ((await s.get<number>("logs")) ?? 0) + 1, r = a.rec;
    await s.put({ logs: n, [`l:${pad(n, 12)}`]: { ownerId: r.ownerId, kind: r.kind, at: r.at, ...(r.caseId ? { caseId: r.caseId } : {}) } });
  },
  "dir.logs": async (s) => [...(await s.list<SuspensionRecord>({ prefix: "l:" })).values()],
  // M116 step 5: an owner leaves the list when their account is deleted (the counter stays, so numbers are never reused).
  "dir.removeOwner": async (s, a: { ownerId: string }) => {
    const n = await s.get<number>(`id:${a.ownerId}`);
    if (n === undefined) return;
    await s.delete([`id:${a.ownerId}`, `o:${pad(n, 12)}`]);
  },
  // The kept deleted lines, by their HMAC key (deleted.ts).
  // M116 step 5 review: a line goes at its `until` (the end of its month, at least 3 days after the delete); a line past it
  // reads as none, and the due ones are deleted here.
  "dir.deletedGet": async (s, a: { key: string; now: number }) => {
    await pruneDeleted(s, a.now);
    const l = await s.get<DeletedLine>(`del:${a.key}`);
    return l && deletedLineLive(l, a.now) ? l : null;
  },
  // Audit run 2, finding 2: a line already kept is merged with the new one (mergeDeletedLines), never overwritten, so a
  // second delete's empty line cannot wipe out the spend and the nonces of the first.
  "dir.deletedPut": async (s, a: { key: string; line: DeletedLine }) => {
    await pruneDeleted(s, a.line.at);
    const was = await s.get<DeletedLine>(`del:${a.key}`), l = mergeDeletedLines(was, a.line);
    if (was && was.until !== l.until) await s.delete([deletedIndex(was.until, a.key)]);
    await s.put({ [`del:${a.key}`]: { at: l.at, day: l.day, dayUsd: l.dayUsd, month: l.month, monthUsd: l.monthUsd, nonces: l.nonces, until: l.until }, [deletedIndex(l.until, a.key)]: a.key });
  },
  // M116 step 5 review: a deleted owner's suspension log lines keep their kind, date and case, under the deleted marker
  // (DELETED_PREFIX and the HMAC) instead of the owner id. The log is small: suspensions are rare.
  "dir.forgetLog": async (s, a: { ownerId: string; marker: string }) => {
    const out: Record<string, SuspensionRecord> = {};
    for (const [k, r] of await s.list<SuspensionRecord>({ prefix: "l:" })) if (r.ownerId === a.ownerId) out[k] = { ...r, ownerId: a.marker };
    if (Object.keys(out).length) await s.put(out);
  },
  // M116 step 5 review: one page of the owner list, after the cursor (an owner's number in the list).
  "dir.ownerPage": async (s, a: { after?: number; limit: number }): Promise<OwnerPage> => {
    const page = await s.list<string>({ prefix: "o:", limit: a.limit, ...(a.after !== undefined ? { startAfter: `o:${pad(a.after, 12)}` } : {}) });
    const keys = [...page.keys()], last = keys[keys.length - 1];
    return { owners: [...page.values()], next: page.size === a.limit && last ? Number(last.slice(2)) : null };
  },

  // ---- payments ----
  "pay.claim": async (s, a: { id: string; now: number }) => {
    const ids = await s.list<number>({ prefix: "h:" }), old: string[] = [];
    for (const [k, at] of ids) if (a.now - at > WEBHOOK_KEEP_MS) old.push(k);
    await deleteAll(s, old);
    if (ids.has(`h:${a.id}`) && !old.includes(`h:${a.id}`)) return false;
    await s.put({ [`h:${a.id}`]: a.now });
    return true;
  },
  "pay.release": async (s, a: { id: string }) => { await s.delete([`h:${a.id}`]); },
  // M116 step 5 review: money for a deleted account, for the operator to refund (Dodo ids only).
  "pay.flagRefund": async (s, a: { r: RefundNeeded }) => {
    const r = a.r;
    if ((await s.get(`rn:${r.id}`)) !== undefined) return;
    await s.put({ [`rn:${r.id}`]: { id: r.id, kind: r.kind, at: r.at, eventType: r.eventType, ...(r.customerId ? { customerId: r.customerId } : {}), ...(r.mode ? { mode: r.mode } : {}) } });
  },
  // M139: launch seats, one key per subscription id and a count beside them, so the count is one read.
  "pay.seat": async (s, a: { id: string; mode: string }) => {
    const k = `ls:${a.mode}:${a.id}`;
    if ((await s.get(k)) !== undefined) return;
    const n = (await s.get<number>(`lsn:${a.mode}`)) ?? 0;
    await s.put({ [k]: 1, [`lsn:${a.mode}`]: n + 1 });
  },
  "pay.seats": async (s, a: { mode: string }) => (await s.get<number>(`lsn:${a.mode}`)) ?? 0,
  "pay.refunds": async (s) => [...(await s.list<RefundNeeded>({ prefix: "rn:" })).values()],
  "pay.clearRefund": async (s, a: { id: string }) => (await s.delete([`rn:${a.id}`])) > 0,
  "pay.link": async (s, a: { customerId: string }) => (await s.get<string>(`c:${a.customerId}`)) ?? null,
  "pay.setLink": async (s, a: { customerId: string; userId: string }) => { await s.put({ [`c:${a.customerId}`]: a.userId }); },
  // M116 step 5: a deleted account's customer links and report payments point at its marker (DELETED_PREFIX + key) from now on,
  // so a late event finds no person. Only entries that point at this owner are changed.
  "pay.forget": async (s, a: { ownerId: string; customerIds: string[]; paymentIds: string[]; marker: string }) => {
    const out: Record<string, string> = {};
    for (const k of [...a.customerIds.map((c) => `c:${c}`), ...a.paymentIds.map((p) => `r:${p}`)]) if ((await s.get<string>(k)) === a.ownerId) out[k] = a.marker;
    if (Object.keys(out).length) await s.put(out);
  },
  // M116: which owner a report payment belongs to, so a refund (whose metadata is its own) finds the credit. The first one stays.
  // `removed`: a full refund or a lost dispute for this payment came before the payment itself (marker `x:`).
  "pay.setReportOwner": async (s, a: { paymentId: string; ownerId: string }) => {
    const removed = (await s.get<number>(`x:${a.paymentId}`)) !== undefined;
    const was = await s.get<string>(`r:${a.paymentId}`);
    if (was !== undefined) return { ownerId: was, removed };
    await s.put({ [`r:${a.paymentId}`]: a.ownerId });
    return { ownerId: a.ownerId, removed };
  },
  // The owner of a report payment for a refund. Not known: a marker is kept by payment_id (with when), so the payment, if Dodo
  // delivers it later (its retries last about 37 hours), never gives a credit. Refunds and lost disputes are rare and a
  // marker is one short key, so markers are kept.
  "pay.reportOwnerOrMark": async (s, a: { paymentId: string; at: number }) => {
    const owner = await s.get<string>(`r:${a.paymentId}`);
    if (owner !== undefined) return owner;
    if ((await s.get<number>(`x:${a.paymentId}`)) === undefined) await s.put({ [`x:${a.paymentId}`]: a.at });
    return null;
  },

  // ---- releases (M116 step 5: the update feed) ----
  "rel.set": async (s, a: { platform: string; r: Release }) => {
    const r = a.r;
    await s.put({ [`p:${a.platform}`]: { version: r.version, notes: r.notes, url: r.url, signature: r.signature, pubDate: r.pubDate } });
  },
  "rel.get": async (s, a: { platform: string }) => (await s.get<Release>(`p:${a.platform}`)) ?? null,
  "rel.stop": async (s, a: { platform: string }) => {
    const r = await s.get<Release>(`p:${a.platform}`);
    if (!r || r.stopped) return false;
    await s.put({ [`p:${a.platform}`]: { ...r, stopped: true } });
    return true;
  },
  "rel.all": async (s) => [...(await s.list<Release>({ prefix: "p:" }))].map(([k, r]) => [k.slice(2), r]),
};

// ---------- the Store the proxy uses, on top of the objects ----------

export const OWNER = (id: string) => `owner:${id}`;
export const TOKEN = (hash: string) => `token:${hash}`;
export const DIRECTORY = "directory";
export const PAYMENTS = "payments";
export const RELEASES = "releases";

/** Calls one object. A failure is a plain error with no detail. The proxy answers it with a plain 503 (nothing was sent), and the
 *  Worker answers any other route's store failure the same way, never with Cloudflare's own error page. */
export async function callObject<T>(ns: NamespaceLike, name: string, op: string, args: Record<string, unknown> = {}): Promise<T> {
  const res = await ns.get(ns.idFromName(name)).fetch(`https://store.internal/${op}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(args) });
  if (!res.ok) throw new Error("The store could not finish that step.");
  return ((await res.json()) as { r: T }).r;
}

export class DurableStore implements Store {
  /** `links`: the receipt link pages (the RECEIPTS KV namespace), so an account delete deletes them too (S13). */
  constructor(protected ns: NamespaceLike, private clock: () => number = Date.now, private links?: LinkStore) {}
  protected call<T>(name: string, op: string, args: Record<string, unknown> = {}) { return callObject<T>(this.ns, name, op, args); }

  async addUser(hash: string, u: User) {
    // The owner's object first: a token that points at an owner who does not list it finds nobody, which is safe.
    const added = await this.call<string[] | { deleted: true } | null>(OWNER(u.id), "owner.addToken", { hash, tok: { plan: u.plan, status: u.status } });
    if (added && !Array.isArray(added)) throw new Error("That account was deleted.");
    const dropped = added;
    if (!(await this.call<boolean>(TOKEN(hash), "token.set", { ownerId: u.id }))) throw new Error("That token belongs to someone else.");
    // Audit run 2, finding 4 (re-attack round 3): listed as the owner's object says, so a delete that wiped the owner and
    // settled the list between the two steps above is not undone by a plain add here.
    await this.#settleListing(u.id);
    // Best effort: a dropped token already finds nobody (its owner no longer lists it); this only frees its small object.
    for (const h of dropped ?? []) await this.call(TOKEN(h), "token.drop", { ownerId: u.id }).catch(() => {});
  }
  async userByTokenHash(hash: string) {
    const ownerId = await this.call<string | null>(TOKEN(hash), "token.get");
    return ownerId === null ? null : this.call<User | null>(OWNER(ownerId), "owner.user", { ownerId, hash });
  }
  spent(userId: string, now: number) { return this.call<Spent>(OWNER(userId), "owner.spent", { now }); }
  async record(r: UsageRecord) { await this.call(OWNER(r.userId), "owner.record", { r }); }
  begin(userId: string, max: number, id?: string) { return this.call<boolean>(OWNER(userId), "owner.begin", { max, now: this.clock(), ...(id ? { id } : {}) }); }
  async end(userId: string, id?: string) { await this.call(OWNER(userId), "owner.end", { now: this.clock(), ...(id ? { id } : {}) }); }
  start(userId: string, a: StartAsk) { return this.call<Started>(OWNER(userId), "owner.start", a); }
  async finish(userId: string, a: FinishAsk) { await this.call(OWNER(userId), "owner.finish", a); }
  hold(userId: string, usd: number, now: number, limits: Plan, id?: string) { return this.call<boolean>(OWNER(userId), "owner.hold", { usd, now, limits, ...(id ? { id } : {}) }); }
  async unhold(userId: string, usd: number, id?: string) { await this.call(OWNER(userId), "owner.unhold", { usd, ...(id ? { id } : {}) }); }
  listOwnerIds() { return this.call<string[]>(DIRECTORY, "dir.owners"); }
  async suspendOwner(ownerId: string, info: { at: number; caseId?: string }) {
    const r = await this.call<{ tokensRevoked: number; alreadySuspended: boolean; gone?: boolean }>(OWNER(ownerId), "owner.suspend");
    if (!r.alreadySuspended && !r.gone) await this.call(DIRECTORY, "dir.log", { rec: { ownerId, kind: "suspended", at: info.at, caseId: info.caseId } });
    return r;
  }
  async restoreOwner(ownerId: string, info: { at: number; caseId?: string }) {
    if (!(await this.call<boolean>(OWNER(ownerId), "owner.restore"))) return false;
    await this.call(DIRECTORY, "dir.log", { rec: { ownerId, kind: "restored", at: info.at, caseId: info.caseId } });
    return true;
  }
  isSuspended(ownerId: string) { return this.call<boolean>(OWNER(ownerId), "owner.isSuspended"); }
  planOfOwner(ownerId: string) { return this.call<string | null>(OWNER(ownerId), "owner.planOf"); }
  grantedPlanOf(ownerId: string) { return this.call<string | null>(OWNER(ownerId), "owner.grantedPlanOf"); }
  setOwnerPlan(ownerId: string, plan: OwnerPlan, at?: number) { return this.call<boolean | "deleted">(OWNER(ownerId), "owner.setPlan", { plan, ...(at !== undefined ? { at } : {}) }); }
  suspensions() { return this.call<SuspensionRecord[]>(DIRECTORY, "dir.logs"); }
  async signIn(hash: string, u: User, o: SignIn) {
    // M116 step 5: a person coming back after a delete. Their kept line is read first (its spend and nonces go onto the owner
    // in the same write as the token). The line stays until its `until`; the carry is merged, never added twice, and only onto
    // an owner that holds no record from before the line (carryWith).
    const line = o.deletedKey ? await this.call<DeletedLine | null>(DIRECTORY, "dir.deletedGet", { key: o.deletedKey, now: o.now }) : null;
    const r = await this.call<{ used: boolean; dropped: string[]; pending?: boolean }>(OWNER(u.id), "owner.signIn", { hash, tok: { plan: u.plan, status: u.status }, email: o.email, nonce: { id: o.nonceId, until: o.nonceUntil }, now: o.now, ...(line ? { line } : {}) });
    if (r.used) return false;
    // Audit run 2, finding 4: a delete can run whole between the read above and owner.signIn. Its line is read again here,
    // before the token is set, and a new one is settled on the owner in one step: a nonce it holds refuses this sign in (and
    // takes back what owner.signIn wrote), otherwise its nonces stay used and its spend is carried over. Final round: a sign
    // in kept as pending (the owner had nobody in it) always takes this step, which makes it the owner's.
    const late = o.deletedKey ? await this.call<DeletedLine | null>(DIRECTORY, "dir.deletedGet", { key: o.deletedKey, now: o.now }) : null;
    const changed = !!late && JSON.stringify(late) !== JSON.stringify(line);
    let dropped = r.dropped;
    if (changed || r.pending) {
      const settled = await this.call<{ used: boolean; dropped: string[] }>(OWNER(u.id), "owner.lateLine", { hash, nonceId: o.nonceId, now: o.now, ...(changed ? { line: late } : {}), ...(r.pending ? { pending: true } : {}) });
      // Re-attack round 3: the refusal may have emptied the owner after a delete's listing check saw this sign in's write and
      // kept the owner listed. The listing is settled here too, as on the holdsToken path below.
      if (settled.used) { await this.#settleListing(u.id).catch(() => {}); return false; }
      dropped = [...dropped, ...settled.dropped];
    }
    if (!(await this.call<boolean>(TOKEN(hash), "token.set", { ownerId: u.id }))) throw new Error("That token belongs to someone else.");
    // Audit run 2, finding 4 (re-attack round 1): the owner is listed first, and only then is the token checked. A delete that
    // ran whole since the second read wiped this sign in's token: the sign in is refused (the person signs in again), its token
    // object is cleared, and the listing is put back as the owner's object now says (a wiped owner is not listed). A delete
    // after the check is a delete after this sign in, and its own removal takes the owner off the list.
    await this.call(DIRECTORY, "dir.addOwner", { ownerId: u.id });
    if (!(await this.call<boolean>(OWNER(u.id), "owner.holdsToken", { hash }))) {
      await this.call(TOKEN(hash), "token.drop", { ownerId: u.id }).catch(() => {});
      await this.#settleListing(u.id).catch(() => {});
      return false;
    }
    for (const h of dropped) await this.call(TOKEN(h), "token.drop", { ownerId: u.id }).catch(() => {});
    // The kept line is never dropped by a sign in (re-attack round 1): it goes at its `until`. A drop raced a delete in flight,
    // which had written this very line and not yet wiped, so the delete's record was lost. While the owner holds data again the
    // line does not count as deleted (isDeletedOwner), its nonces stay refused, and a later delete merges into it.
    return true;
  }
  /** Audit run 2, finding 4 (re-attack rounds 1 and 3, close round 2): the owner list made to match the owner's object.
   *  Present: listed; not present: taken off. After each change the owner is checked again, and the list changed again when
   *  the owner changed meanwhile. It stops only when a check agrees with the last change, never after a set number of tries.
   *  A read can be stale by the time its change lands (round 3: a delete read "present" from a sign in's write that was then
   *  refused and taken back, and its add landed after the sign in had settled the list). Close round 2: a fixed limit of 5
   *  tries could be used up by three replayed old ID tokens, each flipping the owner twice, and then the last change, a stale
   *  add, was never checked, so the deleted Google id stayed listed. Every step that makes an owner present or not present
   *  settles the list after it, so the last change to the list is always followed by a read that agrees with it, and the list
   *  ends as the owner is. The loop goes round again only when the owner flipped since the last read, and every flip is a
   *  sign in, refusal or delete in flight (a replayed nonce can flip it only before the delete's line is written), so it ends.
   *  Close round 3: each read also clears an owner found not present (owner.present), so whatever a late step left on a
   *  wiped owner is gone once the list is settled. */
  async #settleListing(ownerId: string) {
    let present = await this.call<boolean>(OWNER(ownerId), "owner.present");
    for (;;) {
      await this.call(DIRECTORY, present ? "dir.addOwner" : "dir.removeOwner", { ownerId });
      const now = await this.call<boolean>(OWNER(ownerId), "owner.present");
      if (now === present) return;
      present = now;
    }
  }
  async account(hash: string, now: number) {
    const ownerId = await this.call<string | null>(TOKEN(hash), "token.get");
    return ownerId === null ? null : this.call<Account | null>(OWNER(ownerId), "owner.me", { ownerId, hash, now });
  }
  async dropToken(hash: string) {
    const ownerId = await this.call<string | null>(TOKEN(hash), "token.get");
    if (ownerId === null) return false;
    // The owner's list first: from then on the token finds nobody, even if clearing its own small object fails.
    const dropped = await this.call<boolean>(OWNER(ownerId), "owner.dropToken", { hash });
    await this.call(TOKEN(hash), "token.drop", { ownerId });
    return dropped;
  }
  async dropAllTokens(ownerId: string) {
    const r = await this.call<{ hashes: string[]; stopped: number }>(OWNER(ownerId), "owner.dropAll");
    for (const h of r.hashes) await this.call(TOKEN(h), "token.drop", { ownerId });
    return r.stopped;
  }
  applySubscription(ownerId: string, subscriptionId: string, change: SubChange, at: number) {
    return this.call<boolean | "deleted">(OWNER(ownerId), "owner.applySub", { subId: subscriptionId, change, at });
  }
  async noteRefusedSub(ownerId: string, subscriptionId: string | null, at: number) { await this.call(OWNER(ownerId), "owner.tombSub", { subId: subscriptionId, at }); }
  billingOf(ownerId: string) { return this.call<Billing>(OWNER(ownerId), "owner.billing"); }
  async saveCustomer(ownerId: string, customerId: string, mode: DodoMode = "test") {
    return (await this.call<"deleted" | null>(OWNER(ownerId), "owner.saveCustomer", { customerId, mode })) ?? undefined;
  }
  async addReport(ownerId: string, paymentId: string, at: number, mode?: DodoMode) {
    // The payment's owner first (the first one seen stays), then the credit on that owner's own object.
    const { ownerId: owner, removed } = await this.call<{ ownerId: string; removed: boolean }>(PAYMENTS, "pay.setReportOwner", { paymentId, ownerId });
    return this.call<"added" | "known" | "deleted">(OWNER(owner), "owner.addReport", { paymentId, at, removed, ...(mode ? { mode } : {}) });
  }
  async removeReport(paymentId: string, at = this.clock()): Promise<ReportRemoved> {
    const ownerId = await this.call<string | null>(PAYMENTS, "pay.reportOwnerOrMark", { paymentId, at });
    if (ownerId === null || isDeletedMarker(ownerId)) return { result: "unknown" };   // a deleted account's payment: nothing to take back
    // Close round 4: the owner comes back with "unknown" too (a removed credit was kept on them), so the webhook checks them
    // again after its writes: a refund whose owner was read just before a delete wiped them leaves nothing on the wiped owner.
    const result = await this.call<ReportRemoved["result"]>(OWNER(ownerId), "owner.removeReport", { paymentId, at });
    return { result, ownerId };
  }
  useReport(ownerId: string, a: { now: number; useId?: string; liveNow?: boolean }) { return this.call<ReportUse>(OWNER(ownerId), "owner.useReport", a); }
  /** M116 step 5. The refusal is read first, writing nothing. Then the kept line is written, then the owner's object is wiped
   *  (checked again in that same step), then the other objects forget the owner. A line written for an account whose wipe
   *  then fails or is refused is harmless: the owner still holds data, so it does not count as deleted (isDeletedOwner), and it
   *  is dropped when the person next signs in. What the other objects fail to forget is counted in `leftovers`: the account is
   *  gone either way (its tokens find nobody), and a late payment event still finds the owner deleted. */
  async deleteAccount(ownerId: string, a: { key: string; now: number; hash?: string; liveNow?: boolean }): Promise<Deleted> {
    const asker = { ...(a.hash !== undefined ? { hash: a.hash } : {}), ...(a.liveNow ? { liveNow: true } : {}) };
    const info = await this.call<{ ok: false; why: Exclude<Deleted, { ok: true }>["why"] } | { ok: true; line: DeletedLine }>(OWNER(ownerId), "owner.deleteInfo", { now: a.now, ...asker });
    if (!info.ok) return info;
    // Audit run 2, finding 4 (re-attack round 2): the line is written whole before anything is wiped. The wipe is refused when
    // the owner changed since the line was written ("changed", with the line as of now), and the newer line is written and
    // the wipe tried again. Writing the line again after the wipe left a gap in which a sign in on the wiped owner carried
    // the older, lower line, and a carry is never raised once the owner books.
    type Wiped = { ok: false; why: Exclude<Deleted, { ok: true }>["why"] } | { ok: false; why: "changed"; line: DeletedLine } | { ok: true; line: DeletedLine; hashes: string[]; customerIds: string[]; paymentIds: string[]; teamIds?: string[]; linkIds?: string[] };
    let line = info.line, w: Wiped | undefined;
    for (let i = 0; i < WIPE_TRIES; i++) {
      await this.call(DIRECTORY, "dir.deletedPut", { key: a.key, line });
      w = await this.call<Wiped>(OWNER(ownerId), "owner.wipe", { now: a.now, ...asker, expect: line });
      if (w.ok || w.why !== "changed") break;
      line = w.line;
    }
    if (!w || (!w.ok && w.why === "changed")) return { ok: false, why: "busy" };
    if (!w.ok) return w;
    let leftovers = 0;
    const tidy = async (step: () => Promise<unknown>) => { try { await step(); } catch { leftovers++; } };
    // Re-attack round 1: off the list unless the person signed in again after the wipe (then they stay listed).
    await tidy(() => this.#settleListing(ownerId));
    await tidy(() => this.call(DIRECTORY, "dir.forgetLog", { ownerId, marker: `${DELETED_PREFIX}${a.key}` }));
    if (w.customerIds.length || w.paymentIds.length)
      await tidy(() => this.call(PAYMENTS, "pay.forget", { ownerId, customerIds: w.customerIds, paymentIds: w.paymentIds, marker: `${DELETED_PREFIX}${a.key}` }));
    for (const h of w.hashes) await tidy(() => this.call(TOKEN(h), "token.drop", { ownerId }));
    // S13: out of every team, and every receipt link deleted.
    for (const t of w.teamIds ?? []) await tidy(() => this.call(`team:${t}`, "team.leave", { ownerId }));
    const links = this.links;
    if (links) for (const id of w.linkIds ?? []) await tidy(() => links.delete(`r:${id}`));
    return { ok: true, leftovers };
  }
  /** Tombstone round: the owner object answers, in one call (owner.deleted). The tombstone never goes, so this stays true
   *  long after the deleted line's `until`. The line still counts for an owner wiped before tombstones were written, and
   *  reading it lets go of the lines that are due. */
  async isDeletedOwner(ownerId: string, key: string, now: number, refused?: RefusedEvent) {
    const line = await this.call<DeletedLine | null>(DIRECTORY, "dir.deletedGet", { key, now });
    return this.call<boolean>(OWNER(ownerId), "owner.deleted", { line: line !== null, ...(refused ? { refused: { subId: refused.subscriptionId, at: refused.at } } : {}) });
  }
  async forgetReportOwners(ownerId: string, paymentIds: string[], marker: string) {
    if (paymentIds.length) await this.call(PAYMENTS, "pay.forget", { ownerId, customerIds: [], paymentIds, marker });
  }
  ownerPage(a: { after?: number; limit: number }) { return this.call<OwnerPage>(DIRECTORY, "dir.ownerPage", a); }
  async flagRefund(r: RefundNeeded) { await this.call(PAYMENTS, "pay.flagRefund", { r }); }
  refundsNeeded() { return this.call<RefundNeeded[]>(PAYMENTS, "pay.refunds"); }
  async launchSeat(subscriptionId: string, mode: "test" | "live") { await this.call(PAYMENTS, "pay.seat", { id: subscriptionId, mode }); }
  launchSeatsTaken(mode: "test" | "live") { return this.call<number>(PAYMENTS, "pay.seats", { mode }); }
  clearRefund(id: string) { return this.call<boolean>(PAYMENTS, "pay.clearRefund", { id }); }
  ownerUsage(ownerId: string, a: { month: string; now: number; liveNow?: boolean }) { return this.call<OwnerUsage>(OWNER(ownerId), "owner.usage", a); }
  async setRelease(platform: string, r: Release) { await this.call(RELEASES, "rel.set", { platform, r }); }
  release(platform: string) { return this.call<Release | null>(RELEASES, "rel.get", { platform }); }
  stopRelease(platform: string) { return this.call<boolean>(RELEASES, "rel.stop", { platform }); }
  releases() { return this.call<[string, Release][]>(RELEASES, "rel.all"); }
}

/** Dodo's once only ledger: event ids in the payments object, the newest applied time in each owner's own object. */
export class DurableDodoLedger implements DodoLedger {
  constructor(private ns: NamespaceLike, private clock: () => number = Date.now) {}
  claim(id: string) { return callObject<boolean>(this.ns, PAYMENTS, "pay.claim", { id, now: this.clock() }); }
  async release(id: string) { await callObject(this.ns, PAYMENTS, "pay.release", { id }); }
  lastAppliedAt(userId: string, scope?: string) { return callObject<number | null>(this.ns, OWNER(userId), "owner.lastAt", scope ? { scope } : {}); }
  async setLastAppliedAt(userId: string, ms: number, scope?: string) {
    if (scope) return;   // the subscription's time is kept by owner.applySub in the same write as its state
    await callObject(this.ns, OWNER(userId), "owner.setLastAt", { ms });
  }
}
export class DurableLinkBook implements LinkBook {
  constructor(private ns: NamespaceLike) {}
  get(customerId: string) { return callObject<string | null>(this.ns, PAYMENTS, "pay.link", { customerId }); }
  async set(customerId: string, userId: string) { await callObject(this.ns, PAYMENTS, "pay.setLink", { customerId, userId }); }
  async forget(customerId: string, userId: string, marker: string) { await callObject(this.ns, PAYMENTS, "pay.forget", { ownerId: userId, customerIds: [customerId], paymentIds: [], marker }); }
}
