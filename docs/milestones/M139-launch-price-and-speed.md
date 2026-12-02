# M139: Pro's launch price, and a speed pass on the whole app

Founder, 3 Dec 2026: "optimize the whole app and launch the price". Branch `m139/launch-price-speed` (on `m48/launch`).

## 1. The launch price (built)

The founder's pick between the two honest forms in F35: a launch price with a real end.

- **Prices** (`app/src/prices.json`): Pro $19 a month or $180 a year at launch; `proMonthlyAfterLaunch` $25,
  `proYearlyAfterLaunch` $240, `launchSeats` 500. Max and the report have no launch price.
- **Server** (`usage-proxy`):
  - The product table may give a Pro item a second product, its regular price, marked `{"after_launch": true}`
    (`parseDodoCatalog`). Only Pro; never without its launch product.
  - A seat is taken by a paid subscription on a launch price product, once per subscription id, per Dodo mode
    (`DodoWebhookDeps.launchSeat`, `Store.launchSeat`, the payments object keeps `ls:<mode>:<id>` and a count). Only the
    subscription id is kept, never who it is. A cancelled subscription keeps its seat.
  - `LAUNCH_SEATS = 500` (`plans.ts`). Checkout sells the regular product once the seats are taken (`launchPriceOn`).
  - `/v1/me` says `launchPrice`; `GET /v1/prices` says `{launchPrice, launchSeats}` with no sign in and no count (kept a
    minute per server instance).
- **Dodo test mode:** Pro (monthly, after launch) `pdt_0NtEZ39GYrV4RxjoJwtil` $25, Pro (yearly, after launch)
  `pdt_0NtEZ3B8ATBPWjhX1dLdP` $240, both with the 20 year period.
- **App:** the shell reads `launchPrice` (`account.rs`); `plan.ts proPrices` and `launchLine`; the plans sheet shows the
  line "Launch price for the first 500 people on Pro ... You keep the launch price for as long as you stay on Pro." while
  it is on, and $25 and $240 after.
- **Website:** the pricing page (four tickets: Free, Pro, Max, go live; the table with Max; the till with Max; the FAQ)
  and the terms page. The site text is fixed: when the 500 are taken, its Pro price must be changed by hand
  (`GET /v1/prices` says when).
- Tests: `usage-proxy/test/m116-payments.test.ts` (M139 blocks), `m116-accounts.test.ts`, `app/src/plan.test.ts`
  (M139 block), `account.rs` tests.

## 2. Speed pass

See "What was measured" below (filled in as it is done).
