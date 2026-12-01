# M133: check what you asked, automatically

Approved by the founder on 2 Dec 2026 (Phase 3, item 1: the beginner persona).

## Why
Projects from Lovable or Bolt rarely have tests, so since F34 their receipts mostly said "Works in the browser". A receipt
may honestly say proven when what the person asked for was checked in the browser and kept. M123 checked the ask with
fixed rules only, which read an estimated 15 to 30% of beginner asks ("add an about us page" gave nothing), and had weak
spots: a menu link was never checked for where it went, a single page app made "a page opens" always true, the Settings
hints leaked into every promise step, and each step pressed up to 8 other buttons.

## What changed
- **A model reads the ask** (`review/promises.ts askPromises`, the cheap lane `checker`): the ask, the project's page
  addresses (`pagereach.ts projectRoutes`) and the changed file names, never file contents. Up to 5 promises as JSON,
  each through `validPromise`: a path the project really has or the ask names, words copied from the ask, nothing
  invented. The rules' promises come first; the model's are added. Never asked off the record, with "checks only", with
  no room left in the day's spending, or when it fails or takes more than 8 seconds (the rules then stand alone). Its cost
  is booked like other light calls. Read once a task, kept for its tries.
- **Cleaner, stronger browser steps:** promise steps carry no Settings hints and press no other buttons; a link must lead
  to its page (`expectPath`); a press may say what must show after it (`expectAfterPress`); an app that answers every
  address with the same page (a made up address looks the same, by `fingerprint`) makes "opens" could not check, while
  words still count.
- Plain site addresses with `.html` are allowed in promises (`/about.html`).
- The done card's optional ask line (F33, other tools) has an example and says a fully checked ask can make the receipt
  proven.

## Proof
- `runner/test/m133-ask-model.test.ts`: the model's answer validated (made up words, unknown pages, wrong kinds, code
  fences, too many), rules first, cost booked, never sent when off, slow or failing; clean steps; fallback pages.
- `runner/test/m133-browser.test.ts` (real hidden browser): a menu link to the wrong page is not kept and says where it
  went; the right link is kept; a single page app's fallback cannot make "opens" count.
- Persona journeys (`runner/test/sim/sim-beginner.test.ts`): "add an about us page with our story and put About us in the
  menu" on a site with no tests: all kept, "Done and proven"; the link forgotten: not proven, the missing promise named.
- Done check measure: 7 of 7 planted broken changes caught (including the missing link), 0 false proven, 0 false alarms
  (3 good changes: 2 proven, 1 honestly "Works in the browser").

## Measured with the real model (2 Dec 2026, `runner/scripts/measure-asks.ts --spend`, results in
`docs/metrics/runs/2026-12-02-asks.json`)
20 typical beginner asks on a made up project: the rules alone could check 9 of 20; with the cheap model 17 of 20 (the 3
left, "make the hero more modern", "work better on phones", "speed up the page load", cannot be checked by looking).
Three paid passes, about $0.016 each. Reading every check the model made showed false alarms waiting to happen, so the
gate got stricter between passes:
- words the page must show only when the person said them as words (in quotes, after says, called or to), never a
  description ("a welcome message with the user's name", "a dark mode toggle");
- a link only when the ask asks for a link, menu, nav, header, footer or sidebar;
- a button only by the words it carries (said as words, or right before "button"), and when the ask says where it goes,
  the press must lead there.
