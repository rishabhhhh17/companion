// M133 with the real hidden browser on this Mac (skipped where it is not installed): a link that leads to the wrong page is
// not kept, and an app that answers every address with the same page cannot make "a page opens" count.
import { afterEach, expect, test } from "bun:test";
import { browserCheck, browserInstalled } from "../src/proof/browser.ts";
import { tryPromises, type AskPromise } from "../src/review/promises.ts";

const stops: (() => void)[] = [];
afterEach(() => { while (stops.length) stops.pop()!(); });
const serve = (pages: Record<string, string>, fallback?: string) => {
  const s = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (r) => { const p = new URL(r.url).pathname; const body = pages[p] ?? fallback; return body ? new Response(body, { headers: { "content-type": "text/html" } }) : new Response("not found", { status: 404 }); } });
  stops.push(() => s.stop(true)); return `http://127.0.0.1:${s.port}/`;
};
const link: AskPromise = { kind: "links", path: "/", label: "Pricing", to: "/pricing", say: "the menu links to /pricing" };

test.skipIf(!browserInstalled())("a menu link with the right words that leads to the wrong page is not kept", async () => {
  const url = serve({ "/": "<!doctype html><nav><a href='/plans-old'>Pricing</a></nav><h1>Shop</h1>", "/plans-old": "<h1>Old plans</h1>", "/pricing": "<h1>Pricing</h1>" });
  const [o] = await tryPromises(url, [link], browserCheck, { timeoutMs: 15000 });
  expect(o!.result).toBe("not_kept");
  expect(o!.why).toContain("went to /plans-old, not /pricing");
}, 60_000);

test.skipIf(!browserInstalled())("the right link is kept", async () => {
  const url = serve({ "/": "<!doctype html><nav><a href='/pricing'>Pricing</a></nav><h1>Shop</h1>", "/pricing": "<h1>Pricing</h1>" });
  expect((await tryPromises(url, [link], browserCheck, { timeoutMs: 15000 }))[0]!.result).toBe("kept");
}, 60_000);

test.skipIf(!browserInstalled())("a single page app's fallback: opening /about proves nothing, but its words still count", async () => {
  const shell = "<!doctype html><div id='app'><h1>Acme</h1><p>Welcome to Acme</p></div>";
  const url = serve({}, shell);   // every address answers with the same page, as a single page app's dev server does
  const out = await tryPromises(url, [{ kind: "opens", path: "/about", say: "/about opens" }, { kind: "shows", path: "/about", text: "our story", say: "“our story” shows on /about" }], browserCheck, { timeoutMs: 15000 });
  expect(out.map((o) => o.result)).toEqual(["could_not_check", "not_kept"]);
}, 90_000);
