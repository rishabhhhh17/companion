# M138: payments that work end to end, and a Max plan

Founder, 3 Dec 2026: "let's fix the payments", then "if you're recommending it, let's just start building it" (a Max plan
for "every feature and faster"), "make sure everything is built up ... and consider the cost". Branch `m138/plans` (on
`m137/dodo-test`, which put the server on Dodo's test mode, not deployed: the deploy script refused test payments while the
AI switch is on, see "Deploy" below).

## What was found (code map, 3 Dec)

- The server follows T31 / M116: the plan lives on the Google account, the app reads `GET /v1/me`, buying is
  `POST /v1/checkout`, the report is `POST /v1/report/use`. Built and tested.
- The app does not: the Rust shell still reads the plan from a Dodo license key (T17, `license.rs`) and opens static `/buy/`
  links (`billing.*.json`). Nothing in the app calls `/v1/me`, `/v1/checkout` or `/v1/report/use`. M116 steps 8 and 9 (app
  shell plan, app screens) were never done. A buyer would pay and the app would not notice.
- No shared queue on the server: every account is its own Durable Object, 4 model requests at once, 30 a minute. A
  "priority lane" over other users would be a false claim. More requests at once per plan is real.
- The go live report uses no model; Pro already includes it (`PRO_INCLUDES_REPORT`). It cannot be a Max extra.
- Measured cost (docs/metrics/runs): a checked ask median $0.08 (Sonnet 5.5, highest $0.22); a small fix median $0.011.
  Opus 5.5 costs twice Sonnet per token. No Opus fix has been measured.

## Plans and prices (founder, 3 Dec)

| | Free | Pro | Max |
|---|---|---|---|
| Price | $0 | $19 a month, $180 a year | $39 a month, $360 a year |
| AI included a month (server allowance) | $2 | $5 | $20 |
| A day at most | $0.20 | $0.75 | $3 |
| Model for fixes | Sonnet 5.5 | Sonnet 5.5 | Opus 5.5 |
| Model requests at once | 4 | 4 | 8 |
| Go live report | $29 each | included | included |

Worst case for us a month (Dodo about 4.5% plus $0.40, the full allowance): Pro about $6.30, Max about $22.20. Profit at
worst Pro about $12.70, Max about $16.80. No plan loses money. Nothing is called unlimited (rule 1).

The display of a "regular" price is the founder's call between two honest forms (a launch price with a real end, or the
yearly saving shown against a real monthly price). A crossed out price that is never charged is not built (FTC pricing
guides, EU Omnibus, India's misleading advert rules). Until the founder picks, the app and site show the prices above with
no crossed out price.

## Steps (tests first, each suite green, `scripts/test-all.sh &&` before any merge)

1. **App reads its plan from the server.** The Rust shell asks `GET /v1/me` with the Keychain sign in token (after sign in,
   on wake, and while a checkout is open: a waiting poll), and turns the answer into `plan.state` for the runner and the
   page. Offline keeps the last known plan for a day, then Free. The license key path (T17) is removed: `license.rs`
   keys, `billing.*.json` static links, the paste a key screen. M116 step 8.
2. **Upgrade opens the server's checkout.** `POST /v1/checkout {item}` with the token; the app opens the returned address
   only when it is https on Dodo's checkout hosts; the portal the same way (Manage plan). The report: `POST /v1/report/use`
   before a report starts; a 402 shows the $29 offer.
3. **Max on the server.** `PLANS.max {dailyUsd 3, monthlyUsd 20, inFlight 8}`, Pro and Free `inFlight 4`; the proxy passes
   the plan's `inFlight` to the store; `max_monthly` and `max_yearly` checkout items; Pro to Max as a Dodo plan change
   (`/v1/checkout` for a Pro subscriber of a Max item changes the plan instead of refusing); `bestOf` ranks max above pro.
   The M97 "Max is gone" tests change to "Max is the second paid plan" (F31 gets a line: Max back, founder 3 Dec).
4. **Max in the runner and the app.** `protocol` plans `free | pro | max`; the runner uses Opus 5.5 for the work model and
   always the strong reviewer on Max; the plan card and Get Pro sheet show Pro and Max side by side with what each
   includes, all words in `strings.ts`; `prices.json` holds explicit monthly and yearly prices per plan (the 20% rule goes:
   180 and 360 are the founder's numbers).
5. **Faster go live check, for everyone.** The independent parts of `whyLiveBroken` (env, stripe, pages, database) and of
   the ship gates (secrets, RLS) run at the same time. The proof ladder is not changed: build and tests share the project
   folder and would collide.
6. **Dodo test products for Max** ($39 monthly, $360 yearly, 20 year period so they renew), added to the server's product
   table.
7. **Prices everywhere:** F25, F31, the decisions README, the go live checklist, lawyer questions, architecture,
   usage-proxy README, CHANGELOG; the website (separate repo) after the founder picks the display.

## Deploy

The deploy script refuses Dodo test payments while `PROXY_ON` is on (audit run 2, finding 5). The test run with the founder
uses a short window: `PROXY_ON` off, deploy, `PAYMENTS_ON` on, the purchases, then `PAYMENTS_ON` off and `PROXY_ON` back on.
Every step needs the founder's yes.

## What was built (3 Dec 2026)

1. **Done.** `app/src-tauri/src/account.rs` (plan from `/v1/me`, kept offline a day, checkout and portal answers, report
   use id) and `net.rs`; `shell_plan.rs` rewritten; the license key path removed (`license.rs`, `trial.rs`,
   `reportkey.rs`, `remoteswitch.rs`, `billing.*.json`); sign in and sign out refresh the plan at once.
2. **Done.** The plans sheet (Pro and Max), Open billing, the report credit on save; no key field anywhere.
3. **Done.** `PLANS.max`, `inFlight` per plan in the proxy, `max_monthly` and `max_yearly`, an item must sell its own plan,
   Pro to Max as Dodo's `change-plan` (`prorated_immediately`, `prevent_change`), Max ranks over Pro.
4. **Done.** `protocol` PLANS has max; the strong review on every change on Max (`ReviewDeps.plan`); Careful is Max's
   usual work model unless the person chose one (`commands.ts`).
5. **Not done, on purpose.** Running the go live check's four parts at once changes behaviour the tests pin (the order
   the panel fills in, how a stop and an internal break end). The gain is seconds, and it is not a Max promise.
6. **Done in Dodo test mode:** Max monthly `pdt_0NtDnysZaLqwJbjz4wDzU` ($39), Max yearly `pdt_0NtDnytjJSKSMuDsaO0xA`
   ($360), both with a 20 year period; Pro monthly and yearly moved to $19 and $180. The server's product table with all
   five is ready to load at the deploy.
7. **Done** in this repo (F35, F25, F31, the checklist, lawyer questions, architecture, usage-proxy README, CHANGELOG, the
   privacy note). The website (separate repo) waits for the founder's pick of the price display.
