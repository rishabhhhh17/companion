# F34: what "proven" means on a receipt

Status: decided by the founder, 2 Dec 2026 ("Okay we can go with B").

## The question
The M129 persona panel (docs/status/2026-12-02-sim-panel.md) found that a receipt said "Fixed and proven" when the project
had no tests or build and the only check was that its pages opened with no errors, while nothing checked what the person
asked for. All three reviewers (a Lovable beginner, a solo founder, an agency lead) said one false "proven" loses them, and
that "Fixed" is wrong for new work.

## The decision (option B)
- **Proven** only when a check with a real result passed (the project's build or tests), or what the person asked for was
  checked in the browser and kept (M123).
- When only the project starting and its pages opening were checked: **"Works in the browser"**, with the line "Not fully
  proven: no tests or build ran, and what you asked was not checked." No tick.
- **Done** for new work, **Fixed** for a fix (a task from Fix it, Point at the problem, a practice or a rescue). The receipt
  carries `fix` (M130).
- A History row from before M130 (no steps known) keeps its old words.

## Where
`app/src/verdict.ts` (the only place "proven" is decided), `app/src/model.ts receiptFacts` (realCheck, askedKept, work),
`runner/src/agent.ts` (`fix` on the receipt), `protocol/index.ts`. Tests: `app/src/verdict.test.ts` (M130 block),
`runner/test/sim/sim-beginner.test.ts`.
