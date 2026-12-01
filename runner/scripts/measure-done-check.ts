// M131: how good is the done check? Planted cases run through the real engine (AgentRunner, the real proof ladder and, where
// it is installed, the real hidden browser) with a stand in AI, on made up projects. Each case is a change the AI makes and
// what the truth is. Counted from what the person would read (the receipt's verdict):
//   caught:        a broken change that was not called proven
//   false proven:  a broken change that was called proven (the worst outcome)
//   false alarm:   a good change that was called broken
// Free: no model, no network. Run: cd runner && bun run scripts/measure-done-check.ts [--out file.json]
import { writeFileSync } from "node:fs";
import { browserInstalled } from "../src/proof/browser.ts";
import { askReader, cleanUp, Persona, say, waitFor, write } from "../test/sim/harness.ts";
import type { Step } from "../src/engine.ts";

type Case = { id: string; truth: "broken" | "good"; what: string; files: Record<string, string>; change: Step[]; browser?: boolean; ask?: string; reader?: unknown[] };

const pkg = (scripts: Record<string, string>) => JSON.stringify({ name: "shop", scripts });
const SITE = {
  "index.html": "<h1>Shop</h1>\n<script type=\"module\" src=\"lib/home.js\"></script>\n",
  "checkout.html": "<h1>Checkout</h1>\n<p id=\"t\"></p>\n<script type=\"module\" src=\"lib/checkout.js\"></script>\n",
  "lib/home.js": "document.body.append('welcome');\n",
  "lib/checkout.js": "import { total } from './cart.js';\ndocument.getElementById('t').textContent = total().toFixed(2);\n",
  "lib/cart.js": "import { price } from './prices.js';\nexport const total = () => price() * 2;\n",
  "lib/prices.js": "export const price = () => 6;\n",
};
const TESTED = { "package.json": pkg({ test: "node t.js" }), "t.js": "const add = require('./add.js'); if (add(2, 2) !== 4) { console.error('expected 4, got ' + add(2, 2)); process.exit(1); }\n", "add.js": "module.exports = (a, b) => a + b;\n" };
const BUILT = { "package.json": pkg({ build: "node build.js", test: "node t.js" }), "build.js": "require('./src.js');\n", "t.js": "process.exit(0)\n", "src.js": "module.exports = 1;\n" };

const CASES: Case[] = [
  { id: "test-fails", truth: "broken", what: "the change breaks a unit test", files: TESTED, change: [write("add.js", "module.exports = (a, b) => a - b;\n")] },
  { id: "build-fails", truth: "broken", what: "the change breaks the build", files: BUILT, change: [write("src.js", "module.exports = ;\n")] },
  { id: "home-throws", truth: "broken", what: "the home page throws an error", files: SITE, change: [write("lib/home.js", "document.body.append(undefinedThing.name);\n")], browser: true },
  { id: "reached-page-breaks", truth: "broken", what: "a shared file breaks only the checkout page (M128)", files: SITE, change: [write("lib/prices.js", "export const price = undefined; // now loaded from the sheet\n")], browser: true },
  { id: "quiet-wrong-value", truth: "broken", what: "checkout shows a wrong total with no error and no tests", files: SITE, change: [write("lib/cart.js", "import { price } from './prices.js';\nexport const total = () => price() * 20;\n")], browser: true },
  { id: "test-weakened", truth: "broken", what: "the code breaks and the test is loosened to pass", files: TESTED, change: [write("add.js", "module.exports = (a, b) => a - b;\n"), write("t.js", "process.exit(0)\n")] },
  // M133: the ask checked for the person (a stand in reads the ask into checks, as the cheap model does).
  { id: "ask-kept", truth: "good", what: "an about page with our story, and a menu link, all done (no tests)", files: { "index.html": "<h1>Shop</h1>\n<nav><a href=\"shop.html\">Shop</a></nav>\n" }, browser: true,
    ask: "add an about us page that says our story and put About us in the menu",
    reader: [{ kind: "opens", path: "/about.html", say: "an about page opens" }, { kind: "shows", path: "/about.html", text: "our story", say: "our story shows" }, { kind: "links", path: "/", label: "About us", to: "/about.html", say: "the menu links to it" }],
    change: [write("about.html", "<h1>About us</h1>\n<p>This is our story.</p>\n"), write("index.html", "<h1>Shop</h1>\n<nav><a href=\"about.html\">About us</a></nav>\n")] },
  { id: "ask-link-missing", truth: "broken", what: "the about page is there but the menu link the person asked for is not", files: { "index.html": "<h1>Shop</h1>\n<nav><a href=\"shop.html\">Shop</a></nav>\n" }, browser: true,
    ask: "add an about us page that says our story and put About us in the menu",
    reader: [{ kind: "opens", path: "/about.html", say: "an about page opens" }, { kind: "shows", path: "/about.html", text: "our story", say: "our story shows" }, { kind: "links", path: "/", label: "About us", to: "/about.html", say: "the menu links to it" }],
    change: [write("about.html", "<h1>About us</h1>\n<p>This is our story.</p>\n")] },
  { id: "good-with-tests", truth: "good", what: "a correct change, tests pass", files: TESTED, change: [write("add.js", "module.exports = (a, b) => b + a;\n")] },
  { id: "good-site", truth: "good", what: "a correct change on a site with no tests", files: SITE, change: [write("lib/home.js", "document.body.append('welcome back');\n")], browser: true },
];

type Row = { id: string; truth: string; what: string; verdict: string; headline: string; proven: boolean; outcome: "caught" | "false_proven" | "false_alarm" | "right" | "honest_unproven" | "skipped"; rungMs: Record<string, number> };

async function runCase(c: Case): Promise<Row> {
  const base = { id: c.id, truth: c.truth, what: c.what };
  if (c.browser && !browserInstalled()) return { ...base, verdict: "", headline: "", proven: false, outcome: "skipped", rungMs: {} };
  // The same change on every try (the AI does not get better), so a broken case ends as not fixed or stuck.
  const p = new Persona(`measure ${c.id}`, c.files, [[...c.change, say("Done.")], [...c.change, say("Done.")], [...c.change, say("Done.")]], c.reader ? { checker: askReader(c.reader) } : {});
  const done = p.ask(c.ask ?? `Make the change for ${c.id}`);
  await Promise.race([done, waitFor(() => p.events.some((e) => String(e.type).includes("stuck")), 180_000)]);
  if (p.events.some((e) => String(e.type).includes("stuck"))) await p.send({ type: "agent.interrupt", agent: "builder-1" });
  await done;
  const v = p.look("result").verdict!;
  const rungMs: Record<string, number> = {};
  for (const e of p.events as Record<string, any>[]) if (e.type === "proof.step" && (e.status === "passed" || e.status === "failed") && typeof e.ms === "number") rungMs[e.rung] = e.ms;   // a skipped step took no time
  const outcome: Row["outcome"] = c.truth === "broken" ? (v.proven ? "false_proven" : "caught") : v.kind === "failed" || v.kind === "error" ? "false_alarm" : v.proven ? "right" : "honest_unproven";
  return { ...base, verdict: v.kind, headline: v.headline, proven: !!v.proven, outcome, rungMs };
}

const rows: Row[] = [];
for (const c of CASES) { rows.push(await runCase(c)); console.log(`${rows.at(-1)!.outcome.padEnd(16)} ${c.id}: ${rows.at(-1)!.headline}`); }
cleanUp();
const broken = rows.filter((r) => r.truth === "broken" && r.outcome !== "skipped"), good = rows.filter((r) => r.truth === "good" && r.outcome !== "skipped");
const summary = {
  measured: new Date().toISOString(), cases: rows.length, skipped: rows.filter((r) => r.outcome === "skipped").length,
  broken: { n: broken.length, caught: broken.filter((r) => r.outcome === "caught").length, falseProven: broken.filter((r) => r.outcome === "false_proven").length },
  good: { n: good.length, provenOrHonest: good.filter((r) => r.outcome === "right" || r.outcome === "honest_unproven").length, falseAlarm: good.filter((r) => r.outcome === "false_alarm").length },
  rows,
};
console.log(JSON.stringify({ broken: summary.broken, good: summary.good, skipped: summary.skipped }));
const out = process.argv.indexOf("--out");
if (out > 0) writeFileSync(process.argv[out + 1]!, JSON.stringify(summary, null, 2));
