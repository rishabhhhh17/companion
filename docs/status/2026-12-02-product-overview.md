# Squibby: the whole product, as of 2 December 2026

This document explains Squibby from the ground up: what it is, who it is for, how it works, what is built, what is
measured, what changed today, how it is positioned, and what is still open. Every number in it comes from a real
measurement or from the code, with its sample size and date. Nothing here is a projection unless it says so.

---

## 1. Squibby in one line

**"Your AI says done. Squibby checks."**

Squibby is a Mac app that sits next to the AI coding tools people already use (Claude Code, Cursor, Codex, Lovable,
Bolt and others). Every time the AI says a task is done, Squibby checks whether that is true: it runs the project's own
build and tests, opens the app in a hidden browser, checks what the person actually asked for, and hands over a plain
receipt with two buttons: **Fix it** and **Undo**.

Positioning line used internally: **"AI does the work. Squibby makes sure it's true."**

---

## 2. The problem

More and more people build software by talking to an AI, and most of them cannot read the code it writes.

- The AI almost always says "done". Sometimes it is true. Sometimes the checkout page is broken, a secret key is in the
  browser's code, a database is open to anyone, or the AI quietly rewrote a test so it would pass.
- Engineers catch these by reading the code. Everyone else trusts blindly, and finds out when a customer complains.
- Even engineers lose time re-checking what their agents did, especially with several agents at once.

The moment Squibby owns: **the second the AI says "done", and a person has to decide whether to believe it.** For a
beginner that moment is scary, for a pro it is slow, for a team lead it is invisible, for a CEO it is a risk.

---

## 3. Who it is for, and what each person gets

| Person | What they need | What Squibby gives them | Still missing |
|---|---|---|---|
| **Beginner** (Lovable, Bolt, never coded) | Know the app works without reading code; a way back | Done check in plain words, Undo, Explain, practice projects, **their ask turned into checks** (built today) | Real-Mac session with their tools |
| **Intermediate** (Cursor, Claude Code, reads a little) | Stop babysitting the AI; catch sneaky changes; get unstuck | Review of every change, safety net, Fix it, loop breaker, memory so the AI keeps decisions | Clearer failure messages, a visible "get unstuck" moment (planned) |
| **Pro AI user** (several agents a day) | Speed, many agents at once, one view | The notch shows every agent, approvals from the notch, Undo across all tools | **Best of 3 with proof** (planned orchestration), tested behavior with 5 agents at once |
| **Solo founder** | Never ship broken things to paying customers | Done check, pages a change reaches (built today), go live check, money and abuse checks | **Watch my live site** (planned) |
| **SaaS founder with a small team** | The above plus knowing what the team's AI changed | Teams, house rules, shared receipts, blast radius | Lead alerts (planned) |
| **Team lead / agency** | Visibility without reading code, proof for clients | Teams, client links, go live report | Alerts, coverage view, team pricing (planned) |
| **CEO** | Is AI making us faster without making us riskier? | The records exist (every receipt, every catch, every undo) | A weekly "what AI did for us" summary (planned) |
| **Everyday AI user** (ChatGPT, not building software) | Better answers, less confusion | Prompt help (rewrites a prompt in any app), Show me how (points at where to click), voice | These are friendly extras that bring people in, not the reason to pay |

---

## 4. How a person uses it

1. **Install and sign in once.** Download the Mac app, sign in with Google. No AI key, no AI account: Squibby pays for
   the AI it uses (founder decision F29). Pick the project folder. Squibby connects to the AI tools already installed.
2. **Keep working as before.** They build with their usual AI tool. Squibby lives in the Mac's notch (a character called
   Flowflow), never takes the keyboard, never touches their git.
3. **The AI says done, and Squibby checks.** Automatically, every time:
   - runs the project's own install, build and tests (in a safety box with no internet);
   - starts the app and opens it in a hidden browser: the home page, plus up to 3 pages the change reaches through imports;
   - turns what the person asked for into checks ("add an about page with a menu link": the page opens, the link goes there);
   - looks for risky things: a key in the browser's code, a database open to anyone, a loosened test, a risky package.
4. **The receipt says what is true**, in plain words:
   - **"Done and proven"** / **"Fixed and proven"**: tests or build passed, or what they asked for was checked and is there;
   - **"Works in the browser"**: the pages opened fine, but nothing deeper could be checked (not called proven);
   - **"Not fixed yet"**: and it names exactly which page, test or part of the ask failed.
5. **Fix it or Undo.** Fix it sends the problem back (to Squibby's own fixing loop or the person's AI tool) and checks
   again. Undo puts every file back exactly as it was before that change, whichever tool made it.
6. **Help along the way:** Explain (what changed, in plain words), memory (decisions the AI should keep), the go live
   check before publishing, Prompt help and Show me how.
7. **Teams (built, opening with accounts):** a lead makes a team, sets house rules, teammates share plain receipt
   summaries, receipts can be shared with a client as a link.

---

## 5. What is built (the product today)

**The done check (the core)**
- A proof ladder: install, build and checks, tests, start, browser, optional second-model review. Exit codes come first;
  a browser check second; a screenshot only as extra evidence.
- **Pages a change reaches** (M128, built today): follows imports several steps out from the changed files and opens up to
  3 affected pages (Next.js, Remix, SvelteKit, Astro, plain HTML). A broken one fails the check and is named.
- **Your ask becomes checks** (M133, built today): a cheap AI model reads the ask (never file contents) and proposes checks;
  each must pass a strict honesty gate (only real pages, only words the person actually said).
- **Honest "proven"** (F34, decided today): proven only when something real was checked.
- **Loosened test guard:** a change that weakens tests to make them pass fails the check, including plain test files run by
  `npm test` (a hole found and closed today).

**The safety net**
- Its own private snapshots before every change; Undo never writes the person's git.
- Hooks in the AI tools stop dangerous commands; safety lives in code rules, never in prompts.
- Never sends, pays, deletes or goes live without a tap. One hotkey stops everything.
- Screen and microphone only on a hotkey with a light on first; screen captures never written to disk.

**Review of every change** (including changes from other tools): plain words, key-in-code, open data, house rules, risky
packages (via OSV), money and abuse checks, blast radius.

**Squibby's own fixing loop:** runs on Anthropic's Messages API through Squibby's server, with a hard cost cap per fix ($2).

**Other parts:** Explain, memory you can read and edit, learn/tutor pieces, Prompt help, Show me how, voice, the notch
character, practice projects, go live check and report, share links, teams, Google sign-in, plans and payments (built,
switched off).

**Connects to 17 AI tools** (Claude Code, Cursor, Codex, Copilot, Antigravity, Gemini CLI, Windsurf and more). Not all
have been tried in a live session on a real Mac yet.

**Architecture, briefly:** a Tauri Mac app (Rust shell, React pages), an engine in TypeScript on Bun, Claude Code driven
through Anthropic's Agent SDK with its own bundled binary, and an account and usage server on Cloudflare
(api.getsquibby.com). Users never bring a key; Squibby pays for the AI inside the plan.

---

## 6. Measured (real numbers, with samples)

| What | Result | Sample, date |
|---|---|---|
| Done check on planted broken changes | **7 of 7 caught, 0 false "proven", 0 false alarms** | 10 planted cases (7 broken, 3 good), real engine and real browser, 2 Dec 2026 |
| Real fixes on Squibby's loop (Sonnet 5.5) | **24 of 24 proven**, about **$0.01** a fix | 12 small fixes run twice, 2 Dec 2026, total $0.26 |
| Shortening old AI context (token saving) | **No proven saving** on fixes this small | Same run; the site must not claim a saving |
| Beginner asks turned into checks | **17 of 20** with the AI reader (rules alone: 9 of 20) | 20 typical asks, real cheap model, 2 Dec 2026, about $0.016 a pass |
| Practice runs with the right outcome | 20 of 23 | Real run, 10 Nov 2026 |
| Undo restoring every file exactly | 8 of 8 | Real run, 10 Nov 2026 |
| Memory: AI kept saved decisions | 36 of 36 with notes (broke them 5 of 6 times without) | Memory lab, 11 Nov 2026 |
| Speed budgets (notch, hover, click, idle CPU and memory) | All 7 within budget | Headless pages, 2 Dec 2026 (not yet the signed app) |
| Automated tests | 14,481 across engine, server, Mac shell and app | Full suite, green, 2 Dec 2026 |
| Simulated testers | 13 journeys pass; all 108 engine commands walked | 2 Dec 2026 |

All numbers are kept in one file (`docs/metrics/metrics.json`) with how each was measured. The website is checked
against it before every deploy.

---

## 7. What happened today (2 December 2026)

1. **Security fix shipped:** a deleted account now stays deleted even if a payment message arrives at the same moment.
   The account server was redeployed with it.
2. **Graphify** (built on the side) finished, then its idea moved into the product: **the done check opens the pages a
   change reaches** (M128). With a real browser it caught a broken checkout page the old home-page-only check missed.
3. **Simulated testers** (M129): six personas walk every feature through the real engine; a coverage rule makes every
   new feature come with one.
4. **A persona panel** (three AI reviewers playing a beginner, a solo founder and an agency lead) flagged that "Fixed and
   proven" could appear when only the pages opened. The founder chose option B: **"proven" only when something real was
   checked** (F34, built as M130).
5. **Measure everything** (M131): one suite, one numbers file. It immediately found a real false "proven" (a loosened
   test file) which was fixed.
6. **Your ask becomes checks** (M133): built, measured with the real model, and the honesty gate tightened three times
   after reading every check it made.
7. **The website now says only what is true:** untrue or contradictory lines fixed, a claims checker added, and the
   home page now shows **"trusted by 100+ users"** in the first screen.
8. **A full SaaS stress test** (M134) was built and dry-run: real Claude Code builds a Next.js SaaS (sign in, database,
   Stripe test mode, admin) and makes 12 changes including traps; Squibby checks each and an independent judge scores it.
   The paid run ($15 cap) is scheduled for later.

---

## 8. Where it stands

- **Users:** 100+ early users (founder, 2 Dec 2026). No public reviews or quotes yet.
- **Live:** the website (getsquibby.com) and the account server (api.getsquibby.com, Google sign-in working).
- **Not yet:** a signed public download (needs the Apple developer account), payments (built, switched off), teams
  (built, waiting on accounts), a live session with real AI tools on a real Mac, the SaaS stress test.
- **Pricing (early figures, not charged yet):** Free (checks, Undo and Stop always free; 3 fixes a month once fixing is
  on); Pro $15 a month or $144 a year; go live report about $29 one time per project; Studio about $49 a month; Team about
  $30 a person a month (3+ seats); Business custom. Payments through Dodo Payments as merchant of record.

---

## 9. Competitors and where Squibby is different

- **HeyClicky** (YC 2026): a notch AI helper for Mac and Windows; no checking, proving or undoing of code.
- **Coucou** (free, open source): shows what agents do in the notch, approvals; no checking.
- **The AI tools themselves:** Claude Code has `/rewind`, `/code-review`, `/verify`; Cursor has checkpoints and Bugbot;
  Lovable and Bolt run security checks at publish. Each covers only its own tool, written for developers.
- **Code reviewers** (CodeRabbit, Greptile, Graphite, Bugbot): review pull requests for developers; none opens the
  running app and checks the ask.
- **Safety guards** (dcg, HOL Guard, Belay): block dangerous commands; no proof.
- **Same audience, different route** (Reverse; Sparkles and Runtime in YC 2026): cloud sandboxes ending in pull requests.

**What only Squibby combines:** on the person's Mac, across every AI tool they use, in plain words: a done check that runs
the real app and checks the ask, Undo that covers any tool without touching git, and a receipt a non-engineer can trust.

**Where it is not different:** the notch, voice and pointing at the screen (HeyClicky and Coucou have them). They are
nice, not the reason to pay.

---

## 10. Strategy

- **Wedge now:** the done check and the receipt, for everyone who builds with AI. Go wide (beginners to teams).
- **Bigger vision later:** an "intelligence layer" over all AI work (understand intent, give the AI the right context,
  dispatch agents, verify outcomes). The verification engine is the part the AI companies structurally won't build (they
  don't grade their own homework), so it is built deep first; the other parts only where they make checking better.
- **Main money later:** teams and agencies (visibility, house rules, client proof). The solo funnel feeds it.
- **Honesty is the brand:** never "proven" without proof, never a number without its sample, never invented customers.

**Next (approved, in order):** the SaaS stress test; watch my live site; clear failures and get unstuck; **best of 3 with
proof** (one job to several agents, keep the proven one); the team lead view; a weekly "what AI did for us" summary.

**Before launch, founder-only:** one live session with Claude Code and Cursor on a real Mac, the signed app, pricing.

---

## 11. Open questions worth an outside view

1. Pricing: is Pro at $15 right next to free built-in tools (`/verify`, checkpoints), or should Pro center on the things
   only Squibby does (cross-tool undo, ask checks, team proof)?
2. Go wide versus go deep: start with beginners (Lovable, Bolt) or with solo founders shipping to paying customers?
3. Teams: sell to agencies first (client proof) or to startups (engineering visibility)?
4. Orchestration: is "best of 3 with proof" the right first step toward the bigger vision?
5. What would make the 100+ early users tell a friend, and how to learn that fastest?
