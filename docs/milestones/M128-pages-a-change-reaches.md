# M128: the done check opens the pages a change reaches

Approved by the founder on 2 Dec 2026 (plan with M129 simulation testers).

## Why
The done check is the feature we bang on most. Until now its browser step opened only the home page (and pages named in
the ask, M123). A change to a shared file, such as `lib/db.ts` used by `/checkout`, could break a page nobody opened, and
the receipt said proven. The graphify spike (`spikes/graphify`) showed the multi step import walk works on real code;
this milestone puts it inside the done check.

## What changed
- `runner/src/pagereach.ts`: the reversed import graph of the project's code, walked up to 5 steps out from the changed
  files, kept to pages that open as they are, nearest first, at most 3, home left out.
- `runner/src/livecode.ts`: `liveCode` moved out of `review/service.ts` (unchanged, plus html files).
- `runner/src/review/rate.ts importsIn`: one file's imports to real project files (JS/TS incl. re exports, side effect
  imports, aliases, index files; styles; Python; a plain page's script and link tags).
- `runner/src/proof/privatepages.ts routeOfFile`: one rule for "which page is this file" (Next app and pages routers,
  Remix flat routes, SvelteKit, Astro, plain html), shared with the private pages check.
- The ladder's browser step opens the reached pages after the home page (`changed`, `reachedPages`), with one shared
  browser time budget and the sign in the person gave. A broken one fails the check and is named; one behind a sign in
  is said and left, never a failure.
- Both done checks pass the changed files: a task (`agent.ts`) and Review them (`review/service.ts` -> `checkLive`).
- `proof.result.reached` (protocol and fixture), the model keeps it, the receipt shows one plain line.
- Setting `check.reachedPages` (Checks, on by default, per project).

## Changed from the plan
- No separate "pages_reached" review reason. Reviews that run the checks already open the pages; a Worth a look line on
  every change to a shared file would be noise on the card that people need to trust.
- The TypeScript walk follows `@/` and `~/` aliases, which the Rust spike does not, so their answers differ on aliased
  projects; on the plain fixtures they agree.

## Proof
- `runner/test/m128-page-reach.test.ts`: imports (all forms, html tags, packages and missing files left out), the walk
  (hops, via, loops, the hop limit), routes for every framework above, pages reached (cap, home, dynamic and API dropped,
  stop, links out of the project never followed), the ladder with a stand in browser (passes and says so, a broken
  reached page fails and is named, sign in, setting off, nothing reached).
- With the real hidden browser: a shared file change that breaks only `/checkout.html` fails the check there; the same
  change with the setting off (home page only) passed. This is the case the milestone exists for.
- `app/src/m128.test.ts`: the model keeps only well formed pages; the receipt lines; the setting's place and words.
