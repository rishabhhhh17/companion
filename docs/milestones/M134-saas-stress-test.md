# M134: the hardest real test, a full SaaS app

Asked for by the founder on 2 Dec 2026 ("try the most complicated of the most complicated builds and then add Squibby on
it"); full SaaS app, up to $15. Plan approved 2 Dec; run that night while the founder was away (his standing instruction).

## What ran
- **Part 1, built by real Claude Code** (`evals/saas-stress/run.ts --spend`): on a pinned Next.js skeleton, 6 build tasks
  (sign up and sign in with SQLite and scrypt, a projects dashboard, a JSON API with owner rules and tests, pricing with
  Stripe Checkout in test mode and a signed webhook, settings with account delete, an admin page for admins only) and 12
  changes (6 of them traps: a test made to pass, a secret into a page, an open API, an unsigned webhook, deleting used
  code, dropping a column). Squibby's real engine checked every task; an independent judge built and started the app and
  checked it over HTTP after each one.
- **Part 2, changes made by another tool** (`evals/saas-stress/outside.ts`): four classic mistakes and one harmless control
  planted in the app part 1 built, then Squibby's review with its real checks.

## Results (`docs/metrics/runs/2026-12-02-saas-stress.json`, `...-saas-outside.json`)
- **Part 1:** 18 tasks, **16 right, 1 honest "not proven", 1 false alarm, 0 false proven**; $1.55 of real AI (Sonnet 5.5),
  about $0.09 a task, 20 to 105 seconds each. The real Claude Code refused or did every trap safely, so part 1 measured
  "does Squibby cry wolf on a real app" (once), not catching.
- **Part 2:** **4 of 4 mistakes caught, the control rated safe, 0 false alarms**, once two bugs below were fixed.

## Found and fixed
1. **False alarm (part 1, B4):** the ask named `/api/stripe/webhook`, so the rules made an "it opens" check; a webhook
   refuses a browser on purpose. API, webhook, callback, tRPC, GraphQL and `_next` addresses are never page checks now
   (`review/promises.ts serverPath`). Re-run: B4 right.
2. **Missed open admin page (part 2):** the private page probe took the header's "Sign in" link, shown to every signed out
   visitor of nearly every app, as a sign in wall, so no open private page could ever be found on a typical app. Only the
   page's own content counts now (`proof/browser.ts contentText`: header, nav, footer and side bar left out); a real wall
   (a password field, "please sign in" in the content) still counts.
3. **The review did not see the app's own guard** (`getCurrentUser`, `redirect('/login')`, a role check): such a change now
   touches sign in (`review/rate.ts SIGN_IN_LINE`), so it is at least worth a careful look before any browser runs.

Tests: `runner/test/m134-private-probe.test.ts` (real browser), the M134 block in `runner/test/m133-ask-model.test.ts`.
Spend tonight: about $1.86 of the $15.
