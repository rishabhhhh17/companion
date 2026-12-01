// Tokenization reduction (docs/milestones + the M121 follow on): the pure helpers that keep a conversation's context
// small before it goes to the model, so the same task does not pay for every old turn it has ever had. Nothing here talks
// to a network or the model: the lanes decide when to trim and what to keep, and this only says how much the context has.
// Wired (M126): the fixing loop (engine/messages-loop/loop.ts) sends compactToolResults of its conversation. trimHistory is
// for plain text lanes; the loop cannot drop turns, because each tool_result must answer the tool_use just before it.

/** One turn a lane can send: the conversation's own words, never a system prompt. */
export type ReduceableMessage = { role: "user" | "assistant"; content: string };

/** Rough characters to tokens, for a first cut before the model's own count is read back. */
export const roughTokens = (text: string): number => Math.max(0, Math.ceil(text.length / 4));

/** The whole context a lane sends: the system prompt plus the turns, in the order they go in. */
export const totalTokens = (messages: readonly ReduceableMessage[], system = ""): number =>
  roughTokens(system) + messages.reduce((n, m) => n + roughTokens(m.content), 0);

/**
 * Keep the newest turns of a conversation, dropping the oldest that no longer fit the cap. Pure: it returns a new array
 * and never mutates what it was given. The newest turn is kept unless it is an assistant turn with no turn of the
 * person's before it in what fits: the list never starts with an assistant turn, so it may come back empty.
 */
export function trimHistory(messages: readonly ReduceableMessage[], keepLast: number, maxTokens: number, system = ""): ReduceableMessage[] {
  const floor = Math.min(Math.max(1, keepLast), messages.length);
  let kept = [...messages].slice(-floor);
  while (kept.length > 1 && roughTokens(system) + kept.reduce((n, m) => n + roughTokens(m.content), 0) > maxTokens) kept = kept.slice(1);
  // The Messages API needs the first turn to be the person's: leading assistant turns go (the list may then be empty).
  while (kept.length && kept[0]!.role === "assistant") kept = kept.slice(1);
  return kept;
}

/** The note put where part of an old tool output was left out. */
export const LEFT_OUT = "characters of this older output were left out to keep the conversation small";
/** How many of the newest tool outputs the fixing loop always sends whole. */
export const KEEP_RECENT_RESULTS = 6;
/** The most characters of an older tool output the fixing loop sends (its start and its end). */
export const OLD_RESULT_CHARS = 2_000;

type Block = Record<string, unknown> & { type: string };
type LoopMessage = { role: "user" | "assistant"; content: string | Block[] };

function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const tail = Math.floor(max / 4), head = max - tail;
  return `${text.slice(0, head)}\n[${text.length - head - tail} ${LEFT_OUT}]\n${text.slice(-tail)}`;
}

/**
 * The conversation the fixing loop sends: every turn and every tool id kept, in order, but each tool output older than the
 * newest `keepRecent` cut to its start and end, `maxChars` in all, with a note saying how much was left out. Pure: the
 * conversation given is never changed (the loop keeps it whole for a follow up), and turns with nothing to cut are the
 * same objects.
 */
export function compactToolResults<M extends LoopMessage>(messages: readonly M[], keepRecent: number, maxChars: number): M[] {
  let seen = 0;
  const out = [...messages];
  for (let i = out.length - 1; i >= 0; i--) {
    const m = out[i]!;
    if (!Array.isArray(m.content)) continue;
    let changed = false;
    const blocks = [...m.content];
    for (let k = blocks.length - 1; k >= 0; k--) {
      const b = blocks[k]!;
      if (b.type !== "tool_result") continue;
      if (seen++ < keepRecent || typeof b.content !== "string" || b.content.length <= maxChars) continue;
      blocks[k] = { ...b, content: shorten(b.content, maxChars) };
      changed = true;
    }
    if (changed) out[i] = { ...m, content: blocks };
  }
  return out;
}
