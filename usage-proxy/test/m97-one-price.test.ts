// M97: one price everywhere. The documents the founder, a lawyer or a checkout setup acts on say the price in
// app/src/prices.json, and none of them still names an old price or the Max plan.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import PRICES from "../../app/src/prices.json";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ACTED_ON = ["docs/launch/company-paid-go-live-checklist.md", "docs/launch/legal/lawyer-questions.md", "docs/architecture.md", "usage-proxy/README.md"];

describe("one price everywhere", () => {
  test("the documents people act on say each plan's monthly and yearly price from prices.json (M138)", () => {
    for (const p of ["docs/launch/company-paid-go-live-checklist.md", "docs/launch/legal/lawyer-questions.md", "docs/architecture.md"]) {
      const s = read(p);
      for (const want of [`$${PRICES.proMonthly} a month`, `$${PRICES.proYearly} a year`, `$${PRICES.maxMonthly} a month`, `$${PRICES.maxYearly} a year`]) expect(s, `${p}: ${want}`).toContain(want);
    }
  });
  test("none of them names an old price", () => {
    for (const p of ACTED_ON) expect(read(p), p).not.toMatch(/\$(10|15|20|100) a month|\$(96|72|144) a year|\$8 a month|Pro \$(15|20)|Max \$100/);
  });
  test("the example product table maps Pro and Max, monthly and yearly, plus the one time report", () => {
    const t = JSON.parse(read("usage-proxy/dodo-products.example.json")) as Record<string, { item: string; plan?: string; once?: boolean }>;
    expect(Object.values(t).filter((e) => e.plan !== undefined).map((e) => e.plan)).toEqual(["pro", "pro", "max", "max"]);
    expect(Object.values(t).map((e) => e.item)).toEqual(["pro_monthly", "pro_yearly", "max_monthly", "max_yearly", "report"]);
    expect(Object.values(t).find((e) => e.item === "report")).toEqual({ item: "report", once: true });
  });
  test("the dated history docs say at the top that their prices are superseded", () => {
    for (const p of ["docs/design/2026-10-31-dodo-payments-spec.md", "docs/design/2026-10-31-uiux-overhaul-spec.md", "docs/launch/sales/pricing-options.md"]) {
      expect(read(p).split("\n")[0], p).toMatch(/^> \*\*(Prices superseded|Replaced) \(15 Nov 2026, M97\)/);
    }
    expect(read("docs/decisions/F25-pricing-free-and-pro.md")).toContain("Yearly set by F31, 13 Nov 2026: $144.");
  });
});
