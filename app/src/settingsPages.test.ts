// Settings' pages (the overhaul spec, 3.2 to 3.4 and 7.2): every visible setting in protocol/settings.json has exactly one
// place, on a page's main level or in that page's section of More options, and search finds every one of them; the main
// levels stay short; the rows that own two keys write them as the spec says; and the words follow the copy rules (3.11).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { REGISTRY } from "../../protocol/settings.ts";
import { AT_REST, atRestOf, atRestWrites, CHILD_OF, EDGE_ROWS, livesOff, FIRST_PAGE, HAIRLINE_BEFORE, HIDDEN_OPTIONS, MAIN, mainKeys, MORE_SECTIONS, moreKeys, PAGES, placeOf, ROW_OWNS, SIDEBAR, type Fixed, type PageId } from "./settingsPages.ts";
import { LINE_MAX, moreWords, rowLine } from "./settingsPage.tsx";
import { searchSettingsFor } from "./settingsSearch.ts";
import { wordsOf } from "./settingsRows.ts";
import { S } from "./strings.ts";

const visible = REGISTRY.settings.filter((d) => !d.hidden).map((d) => d.key);
const placedOn = (k: string): string[] => SIDEBAR.flatMap((p) => [...mainKeys(p).map((x) => (x === k ? `${p}` : "")), ...moreKeys(p).map((x) => (x === k ? `more:${p}` : ""))]).filter(Boolean);
const fixedIn = (p: PageId): Fixed[] => [...PAGES[p].groups.flatMap((g) => g.items), ...PAGES[p].more.flatMap((t) => t.items)].flatMap((i) => (typeof i === "string" ? [] : [i.fixed]));

describe("every setting has exactly one place (the spec, 3.4)", () => {
  test("each visible key is on exactly one page's main level or in exactly one More section, and nothing else is", () => {
    for (const k of visible) expect(placedOn(k), k).toHaveLength(1);
    const all = SIDEBAR.flatMap((p) => [...mainKeys(p), ...moreKeys(p)]);
    for (const k of all) expect(visible, `${k} is not a visible setting`).toContain(k);
    expect(all.length).toBe(visible.length);
  });
  test("the hidden setting (the tools tried) has no place and is never found", () => {
    for (const d of REGISTRY.settings.filter((x) => x.hidden)) {
      expect(placedOn(d.key), d.key).toHaveLength(0);
      expect(searchSettingsFor(wordsOf(d.key).label).some((r) => "key" in r.hit && r.hit.key === d.key), d.key).toBe(false);
    }
  });
  // M51 polish (the founder, 1 Nov 2026: "as much customization as possible", "very unique"): Home's look came up from More
  // options to a page of its own, seven more settings one press away, so the main levels together are about 45 now.
  // M74 (the founder: "add all the customizations"; the audit: settings that matter were hard to find): a few came up
  // from More options and the new ones that matter most are on the main levels, still at most ten a page.
  test("each page's main level holds at most 10 settings, and the main levels together are about 50", () => {
    for (const p of SIDEBAR) expect(mainKeys(p).length, p).toBeLessThanOrEqual(10);
    expect(MAIN.size).toBeGreaterThanOrEqual(38);
    // The M103 review (changed on purpose): Saved logins (Your AI tools) came up to Privacy's main level from More options.
    // GLASS (19 Nov 2026, changed on purpose): Material (Glass or Before) joined the Look page's main level.
    expect(MAIN.size).toBeLessThanOrEqual(56);
  });
  test("the main levels are the ones the spec names", () => {
    // M74: the warning before the daily limit, and the most one task may spend, beside it.
    // M93 (changed on purpose): Your name moved to General's More options, Notch, beside the notch that greets you.
    expect(mainKeys("account")).toEqual(["spend.dailyLimit", "spend.warnAt", "spend.pauseAt", "budget.task"]);   // M75: the cost pause beside them   // M68: what to call you, for the hello in the notch
    // M71: the text size moved to the Look page, beside Colour, Character and Layout.
    expect(mainKeys("general")).toEqual(["app.openAtLogin", "island.show", "island.peekOnHover", "island.openForQuestions", "island.display", "home.escStops", "guide.on", "secondLook.on", "files.on", "watch.on"]);
    // GLASS: Material, last on the Look page.
    expect(mainKeys("look")).toEqual(["look.colour", "look.character", "look.layout", "display.textSize", "look.material"]);
    // 2 Nov 2026: what pointing at the notch opens is in More options, first beside how long the notch waits.
    expect(PAGES.general.more.find((t) => t.id === "more.general.notch")!.items[0]).toBe("island.pointOpens");
    // M57 UI 12: the review of changes leads the Fixing page.
    // M74: how strict reviews are, the key warning, this project's own choice and how many times to try a fix came up.
    expect(mainKeys("fixing")).toEqual(["review.mode", "review.modeHere", "review.strictness", "review.keyWarning", "work.tries", "rules.house", "check.install", "check.pageSize", "explain.mode", "undo.protectMyEdits"]);
    // M51 polish: Home's look is its own page, the water's colour with it; the character's page keeps how it moves and lives.
    // M65: the style and the character lead it; the light and the gloss (the Friendly style's water and gel) are in its
    // More options, so it stays at ten.
    // M71 (5 Nov 2026): one black look, so the page holds Colour, Character, Layout and Text size, with nothing more.
    expect(PAGES.look.more).toEqual([]);
    // M111 (changed on purpose): Where the character lives leads its place.
    expect(mainKeys("flowflow")).toEqual(["character.lively", "look.size", "character.name", "character.lives", "character.edge", "character.dockWhen", "character.peek", "character.stick", "character.follow", "sound.on"]);
    // The overhaul spec (3.4): Prompt help, split out of voice.on, is its own group on Keys and voice.
    expect(mainKeys("keys")).toEqual(["keys.hotkeys", "voice.on", "talk.voice", "talk.speak", "talk.captions", "talk.dictate", "prompt.on"]);
    // M74: what goes to Claude, and how long safety copies are kept.
    // The M103 review (changed on purpose): what your own AI tools may read of your saved logins, beside sharing.
    expect(mainKeys("privacy")).toEqual(["sharing.hide", "calls.quiet", "safety.savedLogins", "memory.paused", "privacy.neverSend", "review.send", "undo.keepSize", "undo.keepAge"]);
    // M89: Install updates while away sits under the daily check it depends on.
    expect(mainKeys("about")).toEqual(["updates.daily", "updates.quiet"]);
    expect(mainKeys("more")).toEqual([]);
  });
  test("every part that is not a setting has one place and its words", () => {
    const fixed = SIDEBAR.flatMap(fixedIn);
    expect(new Set(fixed).size).toBe(fixed.length);
    expect(fixed.sort()).toEqual((Object.keys(S.setFixed) as Fixed[]).sort());
    // M141: signing in leads Account, then the plan; the danger zone is Privacy's last group.
    expect(PAGES.account.groups[0].items).toEqual([{ fixed: "google" }]);
    expect(PAGES.account.groups[1].items).toEqual([{ fixed: "plan" }]);
    expect(PAGES.privacy.groups.at(-1)!.items).toEqual([{ fixed: "danger" }]);
    expect(placeOf("google")).toMatchObject({ page: "account", group: "account.signin" });
  });
});

describe("the sidebar and the groups (the spec, 3.2)", () => {
  test("nine pages, in order (Look after General since M51), a hairline before About, and Settings opens on General the first time", () => {
    expect(SIDEBAR).toEqual(["account", "general", "look", "fixing", "flowflow", "keys", "privacy", "about", "more"]);
    expect(HAIRLINE_BEFORE).toBe("about");
    expect(FIRST_PAGE).toBe("general");
    for (const p of SIDEBAR) { expect(S.pages[p].title, p).toBeTruthy(); expect(S.pages[p].sub, p).toBeTruthy(); }
    expect(S.pages.keys.title).toBe("Keys and voice");
    expect(S.pages.more.title).toBe("More options");
  });
  test("every group and topic has its title (the preview card has none), and More's sections follow the sidebar", () => {
    for (const p of SIDEBAR) {
      for (const g of PAGES[p].groups) expect(g.id === "flowflow.preview" || !!S.setGroupTitles[g.id], g.id).toBe(true);
      for (const t of PAGES[p].more) expect(S.setGroupTitles[t.id], t.id).toBeTruthy();
    }
    // M71: the Look page has nothing more (its extras were the retired light and gloss).
    expect(MORE_SECTIONS).toEqual(["account", "general", "fixing", "flowflow", "keys", "privacy"]);
    // Powers, Advanced and the Squibby heading are gone; "Flow" is "Fix" everywhere a person reads it.
    const titles = JSON.stringify([S.pages, S.setGroupTitles]);
    expect(titles).not.toMatch(/Powers|Advanced/);
    expect(wordsOf("flow.on").label).toBe("Fix");
  });
  test("a topic whose tool is off says how to turn it on, and child rows follow their parent switch", () => {
    for (const p of SIDEBAR) for (const t of PAGES[p].more) if (t.parent) expect(REGISTRY.settings.find((d) => d.key === t.parent)?.kind, t.id).toBe("switch");
    for (const [child, parent] of Object.entries(CHILD_OF)) {
      // M74: the quiet hours' two times follow their own switch, in the same topic.
      if (parent === "quiet.on") { expect(placeOf(child)!.topic, child).toBe(placeOf(parent)!.topic); continue; }
      expect(mainKeys("keys"), child).toContain(child); expect(parent).toBe("voice.on");
    }
    expect(S.setFrame.turnOnTool("Convert files")).toBe("Turn on Convert files in General to use these.");
  });
  test("a deep link finds a page, a group, a topic, a setting or a part", () => {
    expect(placeOf("general")).toMatchObject({ page: "general", more: false });
    expect(placeOf("account.spending")).toMatchObject({ page: "account", group: "account.spending" });
    expect(placeOf("spend.dailyLimit")).toMatchObject({ page: "account", group: "account.spending" });
    expect(placeOf("character.stick")).toMatchObject({ page: "flowflow", group: "flowflow.place" });
    expect(placeOf("budget.plan")).toMatchObject({ page: "more", topic: "more.account.spending" });
    expect(placeOf("budget.task")).toMatchObject({ page: "account", group: "account.spending" });   // M74
    expect(placeOf("plan")).toMatchObject({ page: "account", group: "account.plan" });
    expect(placeOf("no.suchKey")).toBeNull();
  });
});

describe("At rest: one control for two keys (the spec, 3.4)", () => {
  test("Show, Half and Hidden read and write Tuck into the edge and Stick to the edge", () => {
    expect(ROW_OWNS["character.peek"]).toEqual(["character.peek", "character.stick"]);
    expect(AT_REST).toEqual(["show", "half", "hidden"]);
    expect(atRestOf(false, true)).toBe("show");
    expect(atRestOf(false, false)).toBe("show");
    expect(atRestOf(true, true)).toBe("half");
    expect(atRestOf(true, false)).toBe("hidden");
    expect(atRestWrites("show")).toEqual([["character.peek", false]]);
    expect(atRestWrites("half")).toEqual([["character.peek", true], ["character.stick", true]]);
    expect(atRestWrites("hidden")).toEqual([["character.peek", true], ["character.stick", false]]);
    for (const v of AT_REST) { const w = Object.fromEntries(atRestWrites(v)); expect(atRestOf(w["character.peek"], w["character.stick"] ?? true)).toBe(v); }
    expect(Object.keys(S.setRows.atRest.options)).toEqual([...AT_REST]);
  });
  // M51 (the founder, 1 Nov 2026): Deep, hidden until it had a full, tested look (T17), is offered; the old Night is kept
  // only so a saved value still checks out, and is not offered (it reads as Graphite).
  test("the old Night theme is kept but not offered; Graphite, Paper and Deep are (M51)", () => {
    expect(HIDDEN_OPTIONS["look.theme"]).toEqual(["night"]);
    // 2 Nov 2026: Black (the usual) and White (stored as paper, its old value) come first.
    expect(REGISTRY.settings.find((d) => d.key === "look.theme")?.options).toEqual(["black", "paper", "graphite", "deep", "night"]);
  });
});

describe("one line under a row, never a wall (the spec, 3.6; the founder, 31 Oct)", () => {
  test("every row's line is at most about two lines; the rest is behind Learn more", () => {
    for (const k of visible) expect(rowLine(k).length, `${k}: ${rowLine(k)}`).toBeLessThanOrEqual(LINE_MAX);
    // A long help is never lost: Learn more holds it, and the part that never changes.
    const long = visible.filter((k) => wordsOf(k).help.length > LINE_MAX);
    expect(long.length).toBeGreaterThan(20);
    for (const k of long) expect(moreWords(k).join(" "), k).toContain(wordsOf(k).help);
    expect(moreWords("island.show").join(" ")).toContain(S.floors.islandOff);
  });
  test("a choice side by side has short words, so a Segmented control never wraps", () => {
    for (const d of REGISTRY.settings.filter((x) => x.kind === "choice" && (x.options?.length ?? 0) <= 3 && !x.optionsFrom && !["look.water", "character.lively"].includes(x.key))) {
      for (const o of d.options!.filter((x) => !(HIDDEN_OPTIONS[d.key] ?? []).includes(x))) {
        const words = S.setSeg[d.key]?.[o] ?? (wordsOf(d.key).options ?? {})[o] ?? o;
        expect(words.length, `${d.key} ${o}: ${words}`).toBeLessThanOrEqual(12);
      }
    }
  });
});

describe("the copy rules for Settings (the spec, 3.11)", () => {
  const descriptions = Object.entries(S.short);
  test("labels are sentence case with no pronoun; descriptions speak to you, never I or me", () => {
    for (const k of MAIN) {
      const l = wordsOf(k).label;
      expect(l[0], k).toBe(l[0].toUpperCase());
      // A tool's own name ("Show me how") is a name, not a pronoun.
      expect(l.slice(1).replace("how me how", ""), `${k}: ${l}`).not.toMatch(/\b(?:I|me|my)\b/);
    }
    for (const [k, t] of descriptions) expect(t, k).not.toMatch(/\b(?:I|me|my|I'm|I'll)\b/);
  });
  test("buttons start with a verb, never Manage, Submit, Simply or Easily, and no word has a long dash", () => {
    const all = JSON.stringify([S.short, S.setSeg, S.setGroupTitles, S.setGroupFoot, S.setFixed, S.pages, S.danger, S.dangerKeepsProjects, S.dangerKeepsTrial,
      S.setRows, S.keyJobLines, S.plan, S.setFrame.noMatch("x"), S.setFrame.moreLink("General", 3), S.setFrame.restorePage("General")]);
    expect(all).not.toMatch(/[–—]/);
    expect(all).not.toMatch(/\b(?:Manage|Submit|Simply|Easily|simply|easily)\b/);
    expect(S.plan.buttons.billing).toBe("Open billing");
    expect(S.setRows.keySave).toBe("Save key");
    expect(S.settingsOpenSystem).toBe("Open System Settings");
  });
  test("the old labels still find their settings (each went into its synonyms)", () => {
    for (const [q, k] of [["Daily spending limit", "spend.dailyLimit"], ["Speak to me", "talk.speak"], ["Quiet during calls", "calls.quiet"], ["Pause learning", "memory.paused"], ["Explain after a task", "explain.mode"], ["Character size", "look.size"]] as const) {
      expect(searchSettingsFor(q).some((r) => "key" in r.hit && r.hit.key === k), q).toBe(true);
    }
  });
});

describe("where the character lives (M111 review)", () => {
  test("the choice's words never repeat the Screen edge row under it, and fit side by side", () => {
    expect(S.setSeg["character.lives"]).toEqual({ edge: "On an edge", notch: "In the notch" });
    expect(Object.values(S.setSeg["character.lives"] ?? {})).not.toContain(wordsOf("character.edge").label);
  });
  test("in the notch, the rows that place it on the edge are dimmed with why; the notch choice needs the notch on", () => {
    const v = (lives: string, show = true) => (k: string): unknown => (k === "character.lives" ? lives : k === "island.show" ? show : undefined);
    expect([...EDGE_ROWS].sort()).toEqual(["character.dockWhen", "character.edge", "character.peek", "character.position", "character.sameEverywhere"]);
    for (const k of EDGE_ROWS) {
      expect(livesOff(k, v("notch"), "Squibby"), k).toBe(S.m111.edgeOff("Squibby"));
      expect(livesOff(k, v("edge"), "Squibby"), k).toBe("");
    }
    expect(livesOff("character.lives", v("edge", false), "Squibby")).toBe(S.ui.turnOnFirst(wordsOf("island.show").label));
    expect(livesOff("character.lives", v("edge", true), "Squibby")).toBe("");
    expect(livesOff("character.follow", v("notch"), "Squibby")).toBe("");
    expect(S.m111.edgeOff("Squibby").length).toBeLessThanOrEqual(LINE_MAX);
  });
  test("the page dims every one of them, At rest too", () => {
    const src = readFileSync(new URL("./settingsPage.tsx", import.meta.url), "utf8");
    expect(src).toContain("livesOff(item, setting, who)");
    expect(src).toContain("<AtRestRow off={");
  });
});
