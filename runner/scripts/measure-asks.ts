// M133: how many typical beginner asks turn into checks? 20 asks of the kind people type into Lovable, Bolt or Cursor, on a
// made up project with the usual pages. Counted: asks the rules alone could check, and asks the real cheap model (through
// askPromises, with every answer through validPromise) turns into at least one check. Never a real project.
//   bun run scripts/measure-asks.ts                 free: the rules only (no model)
//   bun run scripts/measure-asks.ts --spend [--max-usd 1] [--out file.json]
//       the real cheap model, straight to Anthropic with the test key read from the Keychain in code (companion-dev,
//       never printed), stopped once the run's cost reaches --max-usd.
import { writeFileSync } from "node:fs";
import { getApiKey } from "../src/keychain.ts";
import type { FastLike } from "../src/lanes.ts";
import { estimateUsd, MODELS } from "../src/models.ts";
import { askPromises, promisesFrom, type AskPromise } from "../src/review/promises.ts";
import { keychainRefFrom } from "./realrun-harness.ts";

const ROUTES = ["/", "/about", "/pricing", "/contact", "/login", "/signup", "/dashboard", "/settings", "/blog", "/faq", "/checkout", "/cart"];
const ASKS: { ask: string; changed: string[] }[] = [
  { ask: "add an about us page with our story", changed: ["src/pages/About.tsx", "src/App.tsx"] },
  { ask: "make a pricing page with three plans: Starter, Pro and Team", changed: ["src/pages/Pricing.tsx"] },
  { ask: "add a Get Started button to the header that goes to the signup page", changed: ["src/components/Header.tsx"] },
  { ask: "add a contact form so people can email me", changed: ["src/pages/Contact.tsx"] },
  { ask: "put a FAQ section on the faq page with at least five questions", changed: ["src/pages/Faq.tsx"] },
  { ask: "change the headline on the home page to Grow your plants with us", changed: ["src/pages/Index.tsx"] },
  { ask: "add a link to the blog in the footer", changed: ["src/components/Footer.tsx"] },
  { ask: "make the dashboard show a welcome message with the user's name", changed: ["src/pages/Dashboard.tsx"] },
  { ask: "the checkout page should show the total with tax", changed: ["src/pages/Checkout.tsx", "src/lib/cart.ts"] },
  { ask: "add a dark mode toggle in settings", changed: ["src/pages/Settings.tsx"] },
  { ask: "make the hero section look more modern", changed: ["src/components/Hero.tsx"] },
  { ask: "add a newsletter signup box at the bottom of the home page that says Join our newsletter", changed: ["src/pages/Index.tsx"] },
  { ask: "fix the login page, the button says Sign In but it should say Log in", changed: ["src/pages/Login.tsx"] },
  { ask: "add an empty cart message that says Your cart is empty", changed: ["src/pages/Cart.tsx"] },
  { ask: "create a blog page that lists posts", changed: ["src/pages/Blog.tsx"] },
  { ask: "add testimonials from customers on the home page", changed: ["src/components/Testimonials.tsx"] },
  { ask: "make the site work better on phones", changed: ["src/index.css"] },
  { ask: "add a Back to top button at the bottom of the pricing page", changed: ["src/pages/Pricing.tsx"] },
  { ask: "speed up the page load", changed: ["vite.config.ts"] },
  { ask: "add a 404 page that says Page not found and links back home", changed: ["src/pages/NotFound.tsx"] },
];

function directLane(key: string, model: string, spent: { usd: number }, maxUsd: number): FastLike {
  return {
    async run(req, _onDelta, signal) {
      if (spent.usd >= maxUsd) throw new Error("the run's limit was reached");
      const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal,
        headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: req.maxTokens ?? 600, ...(req.system ? { system: req.system } : {}), messages: [{ role: "user", content: req.text }] }) });
      const j = await res.json() as { content?: { type: string; text?: string }[]; usage?: Record<string, number>; error?: { type: string } };
      if (!res.ok) throw new Error(j.error?.type ?? `status ${res.status}`);
      const costUsd = estimateUsd(model, j.usage ?? {});
      spent.usd += costUsd;
      return { text: (j.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join(""), costUsd };
    },
  };
}

const args = process.argv.slice(2), at = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const spend = args.includes("--spend"), maxUsd = Math.min(1, Number(at("--max-usd") ?? 1) || 1);
let lane: FastLike | undefined;
const spent = { usd: 0 };
const model = at("--model") ?? MODELS.fast;
if (spend) {
  const key = await getApiKey(keychainRefFrom(process.env));
  if (!key) { console.error("No test key in the Keychain (companion-dev). Nothing was spent."); process.exit(1); }
  lane = directLane(key, model, spent, maxUsd);
  console.log(`A real run on ${model}: ${ASKS.length} asks, stopped at $${maxUsd}.`);
}
const rows: { ask: string; rules: AskPromise[]; all: AskPromise[] }[] = [];
for (const a of ASKS) {
  const rules = promisesFrom(a.ask, a.changed);
  const all = lane ? await askPromises({ ask: a.ask, changed: a.changed, routes: ROUTES, lane, book: () => {}, signal: new AbortController().signal, timeoutMs: 20_000 }) : rules;
  rows.push({ ask: a.ask, rules, all });
  console.log(`${String(rules.length).padStart(1)} rules  ${String(all.length).padStart(1)} with model   ${a.ask}`);
  for (const p of all.filter((q) => !rules.includes(q))) console.log(`        + ${p.kind} ${p.path}${p.text ? ` "${p.text}"` : ""}${p.label ? ` [${p.label}]` : ""}${p.to ? ` -> ${p.to}` : ""}`);
}
const withRules = rows.filter((r) => r.rules.length > 0).length, withModel = rows.filter((r) => r.all.length > 0).length;
const summary = { measured: new Date().toISOString(), model: lane ? model : null, asks: rows.length, checkableByRules: withRules, checkableWithModel: withModel, costUsd: Math.round(spent.usd * 10000) / 10000, rows };
console.log(`\n${withRules} of ${rows.length} asks could be checked by the rules alone; ${withModel} of ${rows.length} with the model. Cost $${summary.costUsd.toFixed(4)}.`);
const out = at("--out");
if (out) writeFileSync(out, JSON.stringify(summary, null, 2));
