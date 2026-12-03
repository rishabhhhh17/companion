# F35. Pro at $19, and Max at $39

- **Status:** Founder decision, 3 Dec 2026.
- **Date:** 2026-12-03
- **Related:** F25 (pricing), F31 (yearly, students, invites), T31 (the plan lives on the Squibby account), M138 (built)

## Decision
- **Pro is $19 a month, or $180 a year.** It was $15 and $144 (F25 as changed 6 Nov 2026, F31).
- **Max comes back at $39 a month, or $360 a year** (it went in M97). Max is everything in Pro, plus four times the AI
  included each month ($20 against $5), Careful (the strongest Claude) as the usual model for the work, the stronger
  review on every change, and twice as many AI requests at once (8 against 4).
- **The go live report stays $29 once.** Pro and Max include it.
- **No "regular" crossed out price is shown** unless it is a price that is or will really be charged. The founder asked
  for $25 crossed out to $19; a crossed out price that is never charged is a fake discount (US FTC pricing guides, the
  EU Omnibus rule, India's misleading advert rules), so it is not built. The two honest forms offered: a launch price
  with a real end (for example the first 500 subscribers, then $25), or the yearly saving shown against the real monthly
  price. **Picked 3 Dec 2026 ("launch the price"): the launch price.** Pro is $19 a month or $180 a year for the first 500
  people who start a paid Pro subscription; they keep that price for as long as their subscription runs. After the 500th,
  new Pro subscriptions are $25 a month or $240 a year. The server counts the seats (a paid subscription on a launch
  price product takes one, once; a cancelled one keeps it) and switches the checkout by itself (M139). Max and the report
  have no launch price.
- **Where people buy (3 Dec 2026, M140):** on the website. A buy link signs the person in with Google on the account
  server and opens the same checkout the app opens, for the same account (M140). The app keeps its own buy buttons.
- Students and invite and earn (F31) stay, on Pro monthly. The 20% yearly rule of F31 is replaced by the yearly prices
  above (about 21% and 23% off twelve months).

## Why
- The cost per paying user was measured before choosing: Dodo takes about 4.5% plus $0.40 a payment, and a checked ask
  costs a median $0.08 (docs/metrics/runs, 2 Dec 2026). With every included dollar of AI used, Pro leaves about $12.70 a
  month and Max about $16.80; a typical Pro user about $15.60. No plan loses money.
- $19 and $15 read the same to a buyer ("under $20", below Claude and Cursor); $19 is about 30% more profit per subscriber.
- Max gives the people who run several agents a day a reason to pay more, with only things that are built.
