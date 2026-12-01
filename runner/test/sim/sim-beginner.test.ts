// M129 persona: a beginner who builds with Lovable or Bolt and has never coded. Their AI tool changes a shared file; the
// change breaks a page they did not look at. Squibby's done check must catch it there (M128), say which page in plain
// words, let the AI try again, prove the fix, and Undo must put everything back.
import { afterAll, describe, expect, test } from "bun:test";
import { browserInstalled } from "../../src/proof/browser.ts";
import { cleanUp, keepTranscript, Persona, say, write } from "./harness.ts";

afterAll(cleanUp);

const SHOP = {
  "index.html": "<h1>Plant shop</h1>\n<a href=\"cart.html\">Cart</a>\n",
  "cart.html": "<h1>Cart</h1>\n<script type=\"module\" src=\"lib/cart.js\"></script>\n",
  "checkout.html": "<h1>Checkout</h1>\n<p id=\"total\"></p>\n<script type=\"module\" src=\"lib/checkout.js\"></script>\n",
  "lib/checkout.js": "import { total } from './cart.js';\ndocument.getElementById('total').textContent = 'Total: $' + total().toFixed(2);\n",
  "lib/cart.js": "import { load } from './prices.js';\nexport const total = () => load();\n",
  "lib/prices.js": "export const load = () => 12;\n",
};
const ORIGINAL = SHOP["lib/prices.js"];

describe.skipIf(!browserInstalled())("persona: the Lovable beginner", () => {
  test("a shared file change breaks only checkout: caught there, fixed on the second try, proven, and Undo puts it back", async () => {
    const p = new Persona("Lovable beginner", SHOP, [
      // Round 1: the AI changes the shared prices file in a way that breaks checkout only.
      [write("lib/prices.js", "export const load = () => undefined; // prices now come from the sheet\n"), say("Done. Prices now come from your sheet.")],
      // Round 2 (after the check failed): it fixes it.
      [write("lib/prices.js", "export const load = () => 12.5;\n"), say("Fixed: prices are numbers again.")],
    ]);
    const receipt = await p.ask("Make the prices come from my sheet");

    // The first check failed at the page the change reaches, and said which page.
    const results = p.events.filter((e) => e.type === "proof.result") as Record<string, any>[];
    const firstFail = results.find((r) => r.verdict === "failed");
    expect(firstFail, "the break on checkout must be caught").toBeTruthy();
    const failedStep = (firstFail!.steps as { rung: string; status: string; detail: string }[]).find((s) => s.status === "failed")!;
    expect(failedStep.rung).toBe("browser");
    expect(failedStep.detail).toContain("At /checkout.html, a page this change reaches:");

    // The second try is proven, and the receipt says which other pages it opened.
    expect(receipt.proof).toBe("passed");
    const last = results.at(-1)!;
    expect(last.verdict).toBe("passed");
    expect(last.reached).toEqual([{ route: "/cart.html", status: "opened" }, { route: "/checkout.html", status: "opened" }]);
    const shown = p.look("after the fix");
    expect(shown.verdict?.kind).toBeTruthy();
    expect(shown.m.task?.proof?.reached?.length).toBe(2);

    // Undo puts the shared file back exactly.
    await p.undo();
    expect(p.file("lib/prices.js")).toBe(ORIGINAL);
    // They asked for something new, so Undo must not tell them "the problem is back" (found by this journey, 2 Dec 2026).
    expect(p.look("after Undo").verdict?.say).not.toMatch(/problem is back/i);

    expect(p.fairness()).toEqual([]);
    keepTranscript(p, "beginner");
  }, 240_000);
});
