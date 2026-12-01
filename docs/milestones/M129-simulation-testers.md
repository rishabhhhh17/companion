# M129: simulated testers

Approved by the founder on 2 Dec 2026 ("use simulation testers so that every feature can work, even the new ones").

## What it is
A simulated tester is a persona walking a real journey through the real engine (the AgentRunner, the real proof ladder,
real checkpoints, or the real engine program and the real server code), with a stand in AI on a made up project. It
checks what the person would read: the events folded through the page's own model, the receipt's verdict, the notch's
cards. No model spend, no network, never a real project.

## Personas (runner/test/sim/)
- **The Lovable beginner** (`sim-beginner.test.ts`, real hidden browser): their AI changes a shared prices file, which
  breaks only the checkout page. The check fails there and names it (M128), the AI tries again, the fix is proven, the
  receipt names the pages it opened, Undo puts the file back.
- **The team lead** (`sim-team.test.ts`): two people sign in with a stand in Google, make a team, invite, join, set a house
  rule, share a receipt (off until turned on), read it (no Mac folder in it), remove, leave; a receipt page made by the
  app's own Share button is shared as a link and taken down. The real clients against the real Worker, in this test.
- **The careful person in Settings** (`sim-settings-person.test.ts`, the real engine program): Squibby's own counts on then
  erased; the done line for an unknown AI tool (the folder's name never in it); Go to on an unknown session (nothing opens).
- **The unlucky person** (`sim-unlucky.test.ts`): the same test fails every try; stopped halfway then Undo; a folder with
  nothing to check. Never proven, plain words, nothing left running.

Every journey also passes `fairness()`: no "proven" without a passed check, a checkpoint for every receipt that changed
files, plain words (no raw errors or internals), nothing left running.

## Coverage
`coverage.test.ts`: every one of the 108 protocol commands is sent by a test that drives the real engine. Before M129, 14
were not (teams, share links, the any tool done line, erase counts, Go to); now none. A new command without a journey fails.
Voice, Show me how's capture and the notch drawn on screen are in the Rust shell and stay on the real Mac guide (M109).

## Found and fixed
- After Undo of a checked task the receipt said "The fix is gone, so the problem is back", also when the person had asked
  for something new (the beginner asked for prices from a sheet; an older test even pinned it for "add a sign up page").
  It now says "The checked change is gone. Your project is back as it was before this task."

## Persona panel
Reviewer agents read each persona's transcript (`SIM_TRANSCRIPTS=<folder> bun test test/sim/`) as that person; their
findings are drafts, checked against the code, in `docs/status/2026-12-02-sim-panel.md`.
