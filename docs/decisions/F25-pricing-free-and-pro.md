# F25. Pricing: Free, and Pro at $10 a month
- **Changed by F35 (3 Dec 2026):** Pro is $19 a month or $180 a year, and Max is back at $39 or $360.

- **Status:** Founder decision, 29 Oct 2026 (picked "Free + Pro $10/mo" from three options in the M28 overhaul).
- **Date:** 2026-10-29
- **Related:** F10 (bring your own Claude), F22 (company paid usage, gated), F14 (browser check for everyone), product_research.md section on plans, `usage-proxy/src/plans.ts`, M28

## Decision
- **Free:** the daily habit features (Show me how, voice, Prompt help, Explain an error) and a few fixes a month, with every safety feature, the browser check (F14), undo and receipts.
- **Pro:** $10 a month, or $8 a month billed yearly ($96). Unlimited fixes, Ship with rollback, recaps, all looks. A 14 day trial with no card. Students half off. Regional prices through the merchant of record (Dodo, F22).
- **The message:** "You pay Anthropic directly. We never mark up your AI." Squibby prices the app, not the model.

## Why
- **Anchors (research, 29 Oct 2026):**
  - Apps that run on your own key charge about $8 to $10 (Raycast Pro $10, Superwhisper $8.49).
  - Apps that pay for the model charge $15 to $20 (Wispr Flow $15, HeyClicky Pro $20).
  - a16z finds generous free tiers produce paid users who stay past month 12.
- **Half of HeyClicky's $20,** with no message caps from us, because the user's own Claude pays for the model.

## What changes
- **The usage proxy's plan table** (`usage-proxy/src/plans.ts`) follows this decision for the light features it may carry (F22). Managed usage stays switched off until its own conditions are met.
- **The earlier Plus at $8 in the product research** is replaced by this record.
- **Payments stay off.** Nothing is charged until payments are switched on.

## Changed by the founder, 6 Nov 2026 (built in M79, 11 Nov 2026)
- **Pro is $15 a month** (the founder's answer of 6 Nov 2026, after F29 moved model costs to Squibby). No yearly price is set yet, so no yearly choice shows until the founder sets one.
- **A one time "Is this safe to go live" report at $29** for one project, sold through Dodo like Pro and switched off with it. Pro includes it (to be confirmed by the founder).
- Prices live in one config only, `app/src/prices.json`. What Free and Pro include is one list in `strings.ts` (`S.m79.includes`), with every limit written as "with limits" until it is measured.
- Payments stay off: the build's own switch (`paymentsOn` in `billing.*.json`) and a remote switch (`remoteSwitchUrl`, empty today) must both say yes. Dodo test mode until the founder's account, lawyer and domain exist.

## Pointer, 15 Nov 2026 (M97)
- Yearly set by F31, 13 Nov 2026: $144. The prices live only in `app/src/prices.json`.

## Pointer, 19 Nov 2026 (M116, T31)
- The 14 day trial is dropped (founder, 19 Nov 2026). Free plan, then pay. No trial is built anywhere, on the Mac or on the server.
- Pro comes from the Squibby account, not from a key. The person makes an account with Google, pays on Dodo's page in the browser, and Dodo's webhook turns Pro on for that account. No license key, no code (T31, replacing T17).

## Revisit only if
The founder changes the price, or Anthropic's terms change what Squibby may pay for.
