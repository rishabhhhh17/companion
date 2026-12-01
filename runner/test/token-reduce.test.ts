// Tokenization reduction (docs/milestones + the M121 follow on): the pure helpers that keep a conversation's context
// small before it goes to the model, so the same task does not pay for every old turn it has ever had.
// Tests first: the trim keeps what must stay and never invents words.
import { describe, expect, test } from "bun:test";
import { roughTokens, totalTokens, trimHistory, type ReduceableMessage } from "../src/tokenReduce.ts";

const turn = (role: "user" | "assistant", words: number): ReduceableMessage => ({ role, content: "w".repeat(words * 4) });

describe("token reduction: rough count", () => {
  test("counts roughly four characters a token", () => {
    expect(roughTokens("")).toBe(0);
    expect(roughTokens("abcd")).toBe(1);
    expect(roughTokens("abcde")).toBe(2);
  });
});

describe("token reduction: the whole context", () => {
  test("adds the system prompt and each turn", () => {
    expect(totalTokens([turn("user", 10), turn("assistant", 5)], "sys")).toBe(roughTokens("sys") + roughTokens("w".repeat(40)) + roughTokens("w".repeat(20)));
  });
});

describe("token reduction: trimming history", () => {
  test("keeps the newest turns when the old ones push past the cap", () => {
    const messages = [turn("user", 10), turn("assistant", 10), turn("user", 10), turn("assistant", 10), turn("user", 10), turn("assistant", 10)];
    const kept = trimHistory(messages, 4, 25);
    expect(kept).toHaveLength(2);
    expect(kept[0]!.content.length).toBe(40);
    expect(kept[0]!.role).toBe("user");
  });

  // The 24 Nov review: the Messages API needs the first turn to be the person's, so a trimmed list never starts with an
  // assistant turn.
  test("never starts with an assistant turn", () => {
    const messages = [turn("user", 10), turn("assistant", 10), turn("user", 10), turn("assistant", 10), turn("user", 10), turn("assistant", 10)];
    for (const keep of [1, 2, 3, 4, 5, 6]) for (const cap of [10, 25, 50, 1000]) {
      const kept = trimHistory(messages, keep, cap);
      if (kept.length) expect(kept[0]!.role).toBe("user");
    }
    expect(trimHistory(messages, 3, 1000).map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(trimHistory([turn("user", 2), turn("assistant", 2)], 1, 1000)).toEqual([]);
  });

  test("keeps every turn when the context fits", () => {
    const messages = [turn("user", 2), turn("assistant", 2)];
    expect(trimHistory(messages, 3, 1000)).toHaveLength(2);
  });

  test("never drops below the newest turn it keeps", () => {
    const messages = [turn("user", 40), turn("assistant", 40), turn("user", 40)];
    expect(trimHistory(messages, 1, 100)).toHaveLength(1);
    expect(trimHistory(messages, 1, 100)[0]!.role).toBe("user");
  });
});

// Wired into the fixing loop (M126): old tool outputs are shortened, every turn stays, so each tool_result still answers its
// tool_use (the Messages API refuses a conversation where it does not).
import { compactToolResults, LEFT_OUT } from "../src/tokenReduce.ts";

type B = Record<string, unknown> & { type: string };
const call = (id: string): { role: "assistant"; content: B[] } => ({ role: "assistant", content: [{ type: "tool_use", id, name: "Read", input: {} }] });
const result = (id: string, text: string): { role: "user"; content: B[] } => ({ role: "user", content: [{ type: "tool_result", tool_use_id: id, content: text }] });
const convo = (n: number, size: number) => {
  const m: { role: "user" | "assistant"; content: string | B[] }[] = [{ role: "user", content: "fix the login" }];
  for (let i = 0; i < n; i++) m.push(call(`t${i}`), result(`t${i}`, `${i}:` + "x".repeat(size)));
  return m;
};
const texts = (m: ReturnType<typeof convo>) => m.flatMap((x) => (Array.isArray(x.content) ? x.content : [])).filter((b) => b.type === "tool_result").map((b) => String(b.content));

describe("token reduction: old tool outputs in the fixing loop", () => {
  test("keeps the newest outputs whole and shortens older long ones", () => {
    const m = convo(10, 9000), out = compactToolResults(m, 3, 1000), t = texts(out);
    expect(t.slice(-3)).toEqual(texts(m).slice(-3));
    for (const s of t.slice(0, 7)) { expect(s.length).toBeLessThan(1200); expect(s).toContain(LEFT_OUT); }
  });
  test("every turn and every tool id stays, in order", () => {
    const m = convo(10, 9000), out = compactToolResults(m, 3, 1000);
    expect(out.length).toBe(m.length);
    expect(out.map((x) => x.role)).toEqual(m.map((x) => x.role));
    const ids = (a: ReturnType<typeof convo>) => a.flatMap((x) => (Array.isArray(x.content) ? x.content : [])).map((b) => String(b.id ?? b.tool_use_id));
    expect(ids(out)).toEqual(ids(m));
  });
  test("keeps the start and the end of a shortened output, never invented words", () => {
    const m = convo(5, 9000);
    (m[2]!.content as B[])[0]!.content = "HEAD" + "x".repeat(9000) + "TAIL";
    const s = texts(compactToolResults(m, 1, 1000))[0]!;
    expect(s.startsWith("HEAD")).toBe(true);
    expect(s.endsWith("TAIL")).toBe(true);
    expect(s.replace(/\n\[.*\]\n/, "").replace(/x/g, "")).toBe("HEADTAIL");
  });
  test("short outputs and short conversations are left alone, and the input is never changed", () => {
    const short = convo(10, 200);
    expect(compactToolResults(short, 3, 1000)).toEqual(short);
    const m = convo(10, 9000), before = JSON.stringify(m);
    compactToolResults(m, 3, 1000);
    expect(JSON.stringify(m)).toBe(before);
  });
  test("plain text turns and error flags are kept", () => {
    const m = convo(4, 9000);
    (m[2]!.content as B[])[0]!.is_error = true;
    const out = compactToolResults(m, 1, 1000);
    expect(out[0]).toEqual(m[0]);
    expect((out[2]!.content as B[])[0]!.is_error).toBe(true);
  });
});
