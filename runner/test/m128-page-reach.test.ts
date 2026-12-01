// M128 (docs/milestones/M128-pages-a-change-reaches.md): the pages a change reaches, through imports, several steps out.
// Tests first: the walk follows only real imports to real files, keeps only pages that open as they are, nearest first,
// and never reads outside the project.
import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { importGraph, MAX_REACHED_PAGES, pagesReached, reachedFiles } from "../src/pagereach.ts";
import { routeOfFile } from "../src/proof/privatepages.ts";
import { importsIn } from "../src/review/rate.ts";

const made: string[] = [];
afterEach(() => { while (made.length) rmSync(made.pop()!, { recursive: true, force: true }); });
function project(files: Record<string, string>): string {
  const d = realpathSync(mkdtempSync(join(tmpdir(), "companion-m128-")));
  made.push(d);
  for (const [rel, text] of Object.entries(files)) { mkdirSync(dirname(join(d, rel)), { recursive: true }); writeFileSync(join(d, rel), text); }
  return d;
}

// A small Next app: checkout -> cart -> db; account -> @/lib/db; blog/[id] and an API route also use db.
const NEXT = {
  "package.json": JSON.stringify({ dependencies: { next: "15.0.0" } }),
  "app/page.tsx": "export default function Home() { return 'home'; }\n",
  "app/layout.tsx": "import './globals.css';\nexport default function L({ children }) { return children; }\n",
  "app/globals.css": "body{}\n",
  "app/checkout/page.tsx": "import { total } from '../../lib/cart';\nexport default function Checkout() { return total(); }\n",
  "app/(shop)/cart/page.tsx": "import { total } from '@/lib/cart';\nexport default function Cart() { return total(); }\n",
  "app/account/page.tsx": "import {\n  load,\n} from '@/lib/db';\nexport default function Account() { return load(); }\n",
  "app/blog/[id]/page.tsx": "import { load } from '@/lib/db';\nexport default function Post() { return load(); }\n",
  "app/api/orders/route.ts": "import { load } from '@/lib/db';\nexport async function GET() { return load(); }\n",
  "lib/cart.ts": "export * from './db';\nimport { load } from './db';\nexport const total = () => load();\n",
  "lib/db.ts": "export const load = () => 1;\n",
  "lib/unused.ts": "export const x = 1;\n",
};

describe("M128: imports a file makes", () => {
  test("relative, alias, re export, side effect, require and dynamic import, each to a real file", () => {
    const files = { "a/b.ts": "", "a/c.ts": "", "a/d/index.ts": "", "src/e.ts": "", "a/s.css": "", "a/r.js": "", "a/lazy.tsx": "" };
    const text = "import x from './b';\nexport * from \"./c\";\nimport './s.css';\nconst r = require('./r');\nconst l = await import('./lazy');\nimport y from '@/e';\nimport z from './d';\nimport React from 'react';\n";
    expect(importsIn("a/main.ts", text, new Set(Object.keys(files))).sort()).toEqual(["a/b.ts", "a/c.ts", "a/d/index.ts", "a/lazy.tsx", "a/r.js", "a/s.css", "src/e.ts"]);
  });
  test("a plain page's own scripts and styles, never an outside address", () => {
    const known = new Set(["cart.html", "lib/cart.js", "style.css", "img/x.png"]);
    const page = '<link rel="stylesheet" href="style.css">\n<script src="./lib/cart.js"></script>\n<script src="https://cdn.x/y.js"></script>\n<a href="//evil/x">x</a>\n';
    expect(importsIn("cart.html", page, known)).toEqual(["style.css", "lib/cart.js"]);
  });
  test("a package or a missing file is no import", () => {
    expect(importsIn("a.ts", "import x from 'next';\nimport y from './gone';\n", new Set(["a.ts"]))).toEqual([]);
  });
});

describe("M128: files a change reaches", () => {
  test("nearest first, with how many steps and through which file", () => {
    const g = importGraph(NEXT);
    const r = reachedFiles(g, ["lib/db.ts"], 5);
    const at = (f: string) => r.find((x) => x.file === f);
    expect(at("lib/cart.ts")).toEqual({ file: "lib/cart.ts", hops: 1, via: "lib/db.ts" });
    expect(at("app/account/page.tsx")?.hops).toBe(1);
    expect(at("app/checkout/page.tsx")).toEqual({ file: "app/checkout/page.tsx", hops: 2, via: "lib/cart.ts" });
    expect(at("app/(shop)/cart/page.tsx")?.hops).toBe(2);
    expect(at("lib/unused.ts")).toBeUndefined();
    expect(r.map((x) => x.hops)).toEqual([...r.map((x) => x.hops)].sort((a, b) => a - b));
  });
  test("the hop limit holds, and a loop of imports ends", () => {
    const g = importGraph({ "a.ts": "import './b';\n", "b.ts": "import './a';\nimport './c';\n", "c.ts": "import './d';\n", "d.ts": "" });
    expect(reachedFiles(g, ["d.ts"], 1).map((x) => x.file)).toEqual(["c.ts"]);
    expect(reachedFiles(g, ["d.ts"], 9).map((x) => x.file)).toEqual(["c.ts", "b.ts", "a.ts"]);
  });
});

describe("M128: which page a file is", () => {
  test("Next app and pages routers, SvelteKit, Remix, Astro, plain html", () => {
    expect(routeOfFile("app/page.tsx")).toBe("/");
    expect(routeOfFile("app/checkout/page.tsx")).toBe("/checkout");
    expect(routeOfFile("src/app/(shop)/cart/page.tsx")).toBe("/cart");
    expect(routeOfFile("pages/about.tsx")).toBe("/about");
    expect(routeOfFile("src/pages/team/index.jsx")).toBe("/team");
    expect(routeOfFile("src/routes/pricing/+page.svelte")).toBe("/pricing");
    expect(routeOfFile("app/routes/settings.billing.tsx")).toBe("/settings/billing");
    expect(routeOfFile("app/routes/_index.tsx")).toBe("/");
    expect(routeOfFile("src/pages/contact.astro")).toBe("/contact");
    expect(routeOfFile("public/help.html")).toBe("/help.html");
  });
  test("dynamic, api, private and non page files are not pages", () => {
    for (const f of ["app/blog/[id]/page.tsx", "app/api/orders/route.ts", "pages/api/x.ts", "pages/_app.tsx", "app/routes/posts.$id.tsx", "lib/db.ts", "app/layout.tsx", "src/routes/+layout.svelte"]) expect(routeOfFile(f)).toBeNull();
  });
});

describe("M128: pages a change reaches", () => {
  test("the shared file's pages, nearest first, without home, dynamic or api", async () => {
    const dir = project(NEXT);
    const got = await pagesReached(dir, ["lib/db.ts"]);
    expect(got.map((p) => p.route)).toEqual(["/account", "/cart", "/checkout"]);
    expect(got.find((p) => p.route === "/checkout")).toEqual({ route: "/checkout", file: "app/checkout/page.tsx", hops: 2, via: "lib/cart.ts" });
  });
  test("a changed page is itself reached, at 0 steps", async () => {
    const dir = project(NEXT);
    expect(await pagesReached(dir, ["app/checkout/page.tsx"])).toEqual([{ route: "/checkout", file: "app/checkout/page.tsx", hops: 0, via: "app/checkout/page.tsx" }]);
  });
  test("at most MAX_REACHED_PAGES", async () => {
    const many: Record<string, string> = { "lib/x.ts": "export const x = 1;\n" };
    for (let i = 0; i < 8; i++) many[`app/p${i}/page.tsx`] = "import { x } from '@/lib/x';\n";
    expect((await pagesReached(project(many), ["lib/x.ts"])).length).toBe(MAX_REACHED_PAGES);
  });
  test("nothing for a change no page uses, a project with no pages, or a stopped check", async () => {
    expect(await pagesReached(project(NEXT), ["lib/unused.ts"])).toEqual([]);
    expect(await pagesReached(project({ "a.ts": "import './b';\n", "b.ts": "" }), ["b.ts"])).toEqual([]);
    const stop = new AbortController(); stop.abort();
    expect(await pagesReached(project(NEXT), ["lib/db.ts"], { signal: stop.signal })).toEqual([]);
  });
  test("a link out of the project is never followed", async () => {
    const outside = project({ "app/secret/page.tsx": "import { load } from '../../lib/db';\n", "lib/db.ts": "" });
    const dir = project({ "lib/db.ts": "export const load = 1;\n" });
    symlinkSync(join(outside, "app"), join(dir, "app"));
    expect(await pagesReached(dir, ["lib/db.ts"])).toEqual([]);
  });
});

// ---------- the done check opens the pages a change reaches ----------
import { runLadder } from "../src/proof/ladder.ts";
import { CheckpointStore } from "../src/checkpoints.ts";
import { SIGN_IN_GAP, type BrowserResult } from "../src/proof/browser.ts";

const SITE = {
  "index.html": "<h1>Shop</h1>\n",
  "cart.html": "<h1>Cart</h1>\n<script type=\"module\" src=\"lib/cart.js\"></script>\n",
  "checkout.html": "<h1>Checkout</h1>\n<script type=\"module\" src=\"lib/checkout.js\"></script>\n",
  "lib/checkout.js": "import { total } from './cart.js';\nexport const pay = () => total();\n",
  "lib/cart.js": "import { load } from './db.js';\nexport const total = () => load();\n",
  "lib/db.js": "export const load = () => 1;\n",
};
const fine = (url: string): BrowserResult => ({ ok: true, problems: [], consoleErrors: [], failedRequests: [], visited: [url], ms: 1 });
async function check(o: { changed?: string[]; reachedPages?: boolean; browser?: (url: string) => BrowserResult; files?: Record<string, string> } = {}) {
  const dir = project(o.files ?? SITE);
  const store = new CheckpointStore(realpathSync(mkdtempSync(join(tmpdir(), "companion-m128-s-"))), dir);
  const snap = await store.snapshot("now");
  const opened: string[] = [];
  const r = await runLadder({ project: dir, store, beforeId: snap.id, afterId: snap.id, noRoomWaitsMs: [],
    browser: async (url) => { opened.push(new URL(url).pathname); return (o.browser ?? fine)(url); },
    ...(o.changed ? { changed: o.changed } : {}), ...(o.reachedPages !== undefined ? { reachedPages: o.reachedPages } : {}) });
  return { r, opened, detail: r.steps.find((s) => s.rung === "browser")?.detail ?? "" };
}

describe("M128: the done check", () => {
  test("opens the home page, then the pages the change reaches, nearest first, and says so", async () => {
    const { r, opened, detail } = await check({ changed: ["lib/db.js"] });
    expect(r.verdict).toBe("passed");
    expect(opened).toEqual(["/", "/cart.html", "/checkout.html"]);
    expect(r.reached).toEqual([
      { route: "/cart.html", file: "cart.html", hops: 2, via: "lib/cart.js", status: "opened" },
      { route: "/checkout.html", file: "checkout.html", hops: 3, via: "lib/checkout.js", status: "opened" },
    ]);
    expect(detail).toContain("It also opened /cart.html and /checkout.html, which this change reaches.");
  });
  test("a reached page that breaks fails the check, and says which page", async () => {
    const { r, detail } = await check({ changed: ["lib/db.js"], browser: (url) => url.endsWith("/checkout.html") ? { ...fine(url), ok: false, problems: ["The page showed an error: total is not a function"] } : fine(url) });
    expect(r.verdict).toBe("failed");
    expect(r.failedAt?.rung).toBe("browser");
    expect(detail).toContain("At /checkout.html, a page this change reaches: The page showed an error: total is not a function.");
    expect(r.reached?.map((x) => [x.route, x.status])).toEqual([["/cart.html", "opened"], ["/checkout.html", "broken"]]);
  });
  test("a reached page behind a sign in is said, and is not a failure", async () => {
    const { r, detail } = await check({ changed: ["lib/db.js"], browser: (url) => url.endsWith("/cart.html") ? { ...fine(url), gaps: [SIGN_IN_GAP] } : fine(url) });
    expect(r.verdict).toBe("passed");
    expect(r.reached?.find((x) => x.route === "/cart.html")?.status).toBe("needs_sign_in");
    expect(detail).toContain("/cart.html needs a sign in, so it was not opened.");
  });
  test("off in Settings, or nothing changed, only the home page opens", async () => {
    expect((await check({ changed: ["lib/db.js"], reachedPages: false })).opened).toEqual(["/"]);
    const none = await check({});
    expect(none.opened).toEqual(["/"]);
    expect(none.r.reached).toBeUndefined();
  });
  test("a change no page uses opens only the home page", async () => {
    const { opened, r } = await check({ changed: ["lib/unused.js"], files: { ...SITE, "lib/unused.js": "export const x = 1;\n" } });
    expect(opened).toEqual(["/"]);
    expect(r.reached).toBeUndefined();
  });
});

// With the real hidden browser, where it is installed on this Mac: the shared file breaks only the checkout page.
import { browserInstalled } from "../src/proof/browser.ts";
describe.skipIf(!browserInstalled())("M128: the real hidden browser", () => {
  test("a change to a shared file that breaks only /checkout.html fails the check there, and the home page alone would pass", async () => {
    const broken = { ...SITE, "lib/checkout.js": "import { total } from './cart.js';\ndocument.body.append(String(total().toFixed(2)));\n", "lib/cart.js": "import { load } from './db.js';\nexport const total = () => load();\n", "lib/db.js": "export const load = () => undefined;\n" };
    const dir = project(broken);
    const store = new CheckpointStore(realpathSync(mkdtempSync(join(tmpdir(), "companion-m128-r-"))), dir);
    const snap = await store.snapshot("now");
    const real = await runLadder({ project: dir, store, beforeId: snap.id, afterId: snap.id, noRoomWaitsMs: [], changed: ["lib/db.js"] });
    expect(real.verdict).toBe("failed");
    expect(real.failedAt?.detail).toContain("At /checkout.html, a page this change reaches:");
    const homeOnly = await runLadder({ project: dir, store, beforeId: snap.id, afterId: snap.id, noRoomWaitsMs: [], changed: ["lib/db.js"], reachedPages: false });
    expect(homeOnly.verdict).toBe("passed");
  }, 120_000);
});
