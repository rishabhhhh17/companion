# M135: cross-tool proof

Asked for by the founder on 2 Dec 2026, after ChatGPT's review ("supporting 17 tools in code is not the same as
successfully operating with all 17 in real sessions"). Run that night while the founder was away (his standing
instruction to work alone).

## Done
- **Claude Code: proven.** `runner/scripts/cross-tool-claude.ts` drives the M109 practice session headless with
  Squibby's bundled Claude Code and the test key (never the founder's login), and records each step through
  `scripts/m109-session.ts`, whose own check refuses any result the guard does not agree with. All core steps passed:
  `docs/status/2026-12-02-m109-claude.md` (technical_research.md section 20 item 66).

## Waiting for the founder (about an hour at the Mac, guide: M109)
- **Codex and Gemini CLI:** each needs the person to trust Squibby's project hooks inside the tool, and runs on his own
  account. Both are installed on this Mac.
- **Cursor and Antigravity** (installed), **VS Code with Copilot** and **Windsurf:** apps, driven by a person.

## What may be claimed
Only proven tools may be named as working (index.html already promises this). Today: Claude Code. The site's "17 ai
tools" is what Squibby can connect to, not what was tried live; the founder chose to leave the site as it is for now.
