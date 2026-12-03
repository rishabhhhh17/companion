// M141, from the founder's test window (3 Dec 2026): the plans sheet drew straight over Settings in the glass look, the move
// to Max said Dodo could not be reached when Dodo had taken it, and Settings never showed where to sign in.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { planCard, planProblem, OFF } from "./plan.ts";
import { PAGES } from "./settingsPages.ts";
import { S } from "./strings.ts";

const css = (f: string) => readFileSync(join(import.meta.dir, "ui", f), "utf8");

describe("M141", () => {
  test("in glass, every layer that floats over the page is near solid, never a see through step of glass", () => {
    const glass = css("glass.css");
    const rule = /\[data-material="glass"\] :is\(([^)]*)\) \{ background: var\(--mat-overlay\); \}/.exec(glass);
    expect(rule).not.toBeNull();
    for (const c of [".ui-sheet", ".ui-menu-list", ".ui-pop", ".ui-toast"]) expect(rule![1]).toContain(c);
    // The overlay token really is near solid.
    const alpha = Number(/--mat-overlay: rgba\(\d+, \d+, \d+, ([\d.]+)\)/.exec(css("tokens.css"))![1]);
    expect(alpha).toBeGreaterThanOrEqual(0.95);
  });
  test("a signed out Mac is asked to sign in, never shown Early access, and the sign in leads Account", () => {
    expect(planCard(OFF, null)).toMatchObject({ row: "signedOut", line: S.plan.signInFirst });
    expect(PAGES.account.groups[0].items).toEqual([{ fixed: "google" }]);
  });
  test("a slow plan change says to wait and never to press again; a refusal is not called no internet", () => {
    expect(planProblem("slow")).toContain("Nothing is charged twice");
    expect(planProblem("slow")).not.toMatch(/try again/i);
    expect(planProblem("failed")).not.toMatch(/internet/i);
    expect(S.plan.movingLine).not.toMatch(/in a few seconds\.$/);
  });
});
