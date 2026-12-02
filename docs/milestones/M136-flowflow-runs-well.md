# M136: Flowflow runs really well before launch

Founder ask (2 Dec 2026, night): "before the launch I need Flowflow to run really well". A code review of the notch and the
character found runtime bugs, each with an exact sequence of events that triggers it. Tests first, in
`app/src/m136.test.ts` and `app/src-tauri/src/peek.rs`.

## Fixed

| # | Bug | Sequence | Fix |
|---|---|---|---|
| 1 | The notch said an agent needed you when nothing waited, and one question counted twice | A command a safety rule blocked (a finished line), or a needs approval line plus its approval | `notchFeed.ts attentionSessions` no longer counts task lines; approvals and a stuck loop are the only waiting things |
| 2 | A finished task showed as working again | Receipt, then another agent (the pointer, a review) busy | `islandPanel.ts islandJobs`: after a receipt, working only when the task's own agent is busy |
| 3 | Nothing changed was called fixed | Checks passed, no file changed (verdict kind `passes`, where `proven` is also true) | `miniReceipt` and Home's `resultHero` use `kind === "proven"`; a `passes` result keeps its own verdict line |
| 4 | Flowflow stayed waiting at the edge after the engine went | A question, then `app.runner_restarted` or `app.runner_down` | `peek.rs`: new `EngineGone` news clears questions and waiting agents (mic and Show me are the shell's own and stay) |
| 5 | A dead question stayed on the notch after the engine went down | A question, then `app.runner_down` | `model.ts`: `app.runner_down` clears approvals, stuck, paused and cost pause, as a restart already did |

## Not fixed here (needs a real Mac)

6. Hovering the notch while another app is full screen may not show the panel (`shell_tick.rs`, `main.rs island_show`).
   Likely, not proven: it depends on how macOS places a non activating panel over a full screen space. Check on the
   founder's Mac before touching it.

## Verification

`bun test ./src`, `bun run test:dom`, `cargo test` and the full `scripts/test-all.sh` gate.
