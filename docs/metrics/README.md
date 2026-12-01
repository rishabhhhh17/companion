# Squibby's numbers (M131)

Every number Squibby says about itself, on the website or anywhere else, comes from here, with its sample size, date, the
command that made it and the code version. If it is not here, it is not said. `site-src-r78/_tools/check-claims.mjs`
checks the website against these files before every deploy.

## Free measurements (no model, no money)
`cd runner && bun run scripts/measure-all.ts [--test-log <green scripts/test-all.sh log>]` writes `metrics.json`:
- **speed.*:** the seven speed budgets (M110). The built pages in a headless browser with a stand in shell, not the signed
  app; idle CPU and memory are the measuring process's own (see M110).
- **doneCheck.*:** planted cases through the real engine, the real proof ladder and, where installed, the real hidden
  browser, with a stand in AI (`runner/scripts/measure-done-check.ts`): broken changes caught, broken changes wrongly
  called proven (false proven), good changes wrongly called broken (false alarm), and median check times.
- **sim.*:** the simulated testers (M129) and how many of the protocol commands they walk.
- **product.*:** counts read from the code (AI tools Squibby can connect to, settings, commands).
- **tests.*:** test counts per suite from a green full run.
- **paidEval.*.lastRun:** when each paid eval set last ran (their results stay in `evals/<set>/results/`).

## Paid measurements (the real model, capped, approved per run)
Results go in `runs/` as JSON, with what they cost.
- Token shortening (tokenReduce.ts): `cd runner && bun run scripts/measure-fixes.ts --spend --direct --compact both
  --max-usd 5 --out ../docs/metrics/runs/<date>-token-shortening.json`. 10 small fixes plus 2 longer ones, each run with
  old tool outputs whole and shortened. Approved by the founder 2 Dec 2026 (up to $5). Run 2 Dec ($0.26): 24 of 24 proven, no proven
  saving from shortening on fixes this small.
- Ask checks (M133): `cd runner && bun run scripts/measure-asks.ts --spend --max-usd 1 --out ../docs/metrics/runs/<date>-asks.json`.
  20 typical beginner asks: 9 of 20 checkable by the rules alone, 17 of 20 with the cheap model (2 Dec, about $0.016).
- Older paid results: `docs/status/2026-11-10-real-run.md`, `docs/status/2026-11-11-memory-lab.md`, `evals/*/results/`.

## Real use on this Mac
Each finished task keeps its token counts and each check's time in the task log (`runner/src/tasklog.ts measures()`),
counts only, never sent. Numbers from real use come from there once people use it.
