// M128 (docs/milestones/M128-pages-a-change-reaches.md): the receipt says which other pages the check opened because the
// change reaches them, in plain words; a broken one is the failure itself, so it has no extra line.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { initial, reduce, type Model } from "./model.ts";
import { reachedLines } from "./findingShape.ts";
import { placeOf } from "./settingsPages.ts";
import { S } from "./strings.ts";

const ev = (m: Model, e: Record<string, unknown>) => reduce(m, { v: 1, id: "e", ...e } as never);
const withTask = (): Model => ev(initial(), { type: "checkpoint.created", project: "/p", agent: "a", checkpoint: "cp_1", label: "Before: x", files: 1, skipped: [] });

describe("M128: the pages a change reaches, on the receipt", () => {
  test("the proof keeps only well formed pages, at most five", () => {
    const m = ev(withTask(), { type: "proof.result", agent: "a", verdict: "passed", steps: [], tries: 1,
      reached: [{ route: "/cart", status: "opened" }, { route: 3, status: "opened" }, { route: "/x", status: "made up" }, { route: "/checkout", status: "needs_sign_in" }] });
    expect(m.task?.proof?.reached).toEqual([{ route: "/cart", status: "opened" }, { route: "/checkout", status: "needs_sign_in" }]);
  });
  test("plain lines: opened ones, then the ones behind a sign in; a broken one has no line", () => {
    expect(reachedLines([{ route: "/cart", status: "opened" }, { route: "/checkout", status: "opened" }])).toEqual(["Also opened 2 pages this change reaches: /cart and /checkout."]);
    expect(reachedLines([{ route: "/cart", status: "opened" }])).toEqual(["Also opened 1 page this change reaches: /cart."]);
    expect(reachedLines([{ route: "/account", status: "needs_sign_in" }])).toEqual(["/account needs a sign in, so it was not opened."]);
    expect(reachedLines([{ route: "/checkout", status: "broken" }])).toEqual([]);
    expect(reachedLines(undefined)).toEqual([]);
  });
  test("the receipt draws the lines, only before an Undo", () => {
    const card = readFileSync(new URL("./card.tsx", import.meta.url), "utf8");
    expect(card).toContain("{!undone && reachedLines(m.task?.proof?.reached)");
  });
  test("the setting is in Settings, with plain words", () => {
    // Beside the private pages switch, in the checks group.
    expect(placeOf("check.reachedPages")).toEqual(placeOf("check.privatePages"));
    expect(S.set["check.reachedPages"].label).toBe("Also check the pages a change reaches");
    expect(S.set["check.reachedPages"].help).not.toMatch(/import graph|BFS|hops/i);
  });
});
