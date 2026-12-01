# M131: measure everything

Approved by the founder on 2 Dec 2026 ("measure a lot of things internally and everything we say on the website needs to
be true"). The numbers live in `docs/metrics/` (see its README); the website is checked against them (M132).

## Built
- `runner/scripts/measure-all.ts`: every free measurement into `docs/metrics/metrics.json`, each number with its sample,
  date, command and code version: the speed budgets, the done check on planted cases, the simulated testers, counts from
  the code, test counts from a green full run, and when each paid eval last ran.
- `runner/scripts/measure-done-check.ts`: 8 planted cases through the real engine, the real proof ladder and the real hidden
  browser, with a stand in AI. Counted from the receipt a person reads: broken changes caught, broken changes called proven
  (false proven), good changes called broken (false alarm), and check times.
- The task log keeps each finished task's token counts and each check's time (`tasklog.ts measures()`), counts only, local.
- `runner/scripts/measure-fixes.ts --spend --direct --compact both --max-usd N`: real fixes straight to Anthropic with the
  test key from the Keychain, each run with old tool outputs whole and shortened, plus two longer fixes where shortening
  can matter. Approved up to $5. Run 2 Dec 2026 ($0.26): 24 of 24 fixes proven, about $0.01 a fix on Sonnet 5.5. Shortening on vs off: $0.121 vs $0.135 and 24,520 vs 27,316 input tokens, but the gap is mostly one fix that took 8 steps one time and 4 the other; most fixes need 3 to 6 steps and shortening starts after 6. **No proven saving: the site must not claim one.** Result: `docs/metrics/runs/2026-12-02-token-shortening.json`.

## Found by measuring, and fixed
- **A false proven.** The AI broke the code and rewrote the test file to always pass; the receipt said "Done and proven".
  The loosened test guard (`proof/testguard.ts`) only looked at files named like tests, and `npm test` running `node t.js`
  went unguarded. Now the files the test command runs (through the package.json script) are guarded too: if they check
  less than before (asserts, expects, failing exits, throws), the check fails. First measure: 5 of 6 broken changes caught,
  1 false proven; after the fix: 6 of 6 caught, 0 false proven, 0 false alarms.

## Proof
`runner/test/m131-measure.test.ts` (the task log, through a real task), `runner/test/m131-testguard-script.test.ts` (the
guard, and the real check end to end).
