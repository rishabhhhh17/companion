// M128 (docs/milestones/M128-pages-a-change-reaches.md): the pages a change reaches, through imports, several steps out.
// The done check opens these in the hidden browser too, not only the home page, so a change to a shared file (lib/db.ts)
// cannot quietly break /checkout. The port of spikes/graphify's impact walk, for JavaScript, TypeScript, styles and Python.
//
// Read only, on this Mac only: the project's code as it is now (livecode.ts: no settings or key files, nothing ignored, no
// links followed, bounded). Only real imports to real files count (review/rate.ts importsIn), so every page here is a true
// chain of imports from a changed file; never a guess from names.
import { liveCode } from "./livecode.ts";
import { routeOfFile } from "./proof/privatepages.ts";
import { importsIn } from "./review/rate.ts";

/** The most extra pages one check opens (each costs a few seconds in the browser). */
export const MAX_REACHED_PAGES = 3;
/** How many import steps out from a changed file are followed. */
export const MAX_HOPS = 5;

/** Who imports each file: imported file -> the files that import it. */
export type ImportGraph = Map<string, string[]>;
/** A file a change reaches: how many import steps away, and the file it is reached through. */
export type Reached = { file: string; hops: number; via: string };
/** A page a change reaches, as the URL path it opens at. hops 0: the page file itself changed. */
export type ReachedPage = Reached & { route: string };

/** M133: every page the project has, as the URL paths it opens at (routeOfFile over the project's files), sorted. */
export function projectRoutes(project: string, files: Readonly<Record<string, string>> = liveCode(project)): string[] {
  const out = new Set<string>(["/"]);
  for (const f of Object.keys(files)) { const r = routeOfFile(f); if (r) out.add(r); }
  return [...out].sort();
}

/** The import graph of a project's code (path -> text), reversed: for each file, who imports it. */
export function importGraph(files: Readonly<Record<string, string>>): ImportGraph {
  const known = new Set(Object.keys(files));
  const g: ImportGraph = new Map();
  for (const [by, text] of Object.entries(files)) {
    for (const target of importsIn(by, text, known)) {
      const list = g.get(target);
      if (list) list.push(by); else g.set(target, [by]);
    }
  }
  return g;
}

/** Every file the changed files reach through imports, nearest first (then by path), at most maxHops steps out. The
 *  changed files themselves are not in it. A loop of imports ends: each file is reached once, at its nearest. */
export function reachedFiles(g: ImportGraph, changed: readonly string[], maxHops = MAX_HOPS): Reached[] {
  const seen = new Set(changed);
  let wave: string[] = [...new Set(changed)].sort();
  const out: Reached[] = [];
  for (let hops = 1; hops <= maxHops && wave.length; hops++) {
    const next: Reached[] = [];
    for (const from of wave) for (const by of g.get(from) ?? []) if (!seen.has(by)) { seen.add(by); next.push({ file: by, hops, via: from }); }
    next.sort((a, b) => a.file.localeCompare(b.file));
    out.push(...next);
    wave = next.map((r) => r.file);
  }
  return out;
}

/** The pages the changed files reach, nearest first, at most MAX_REACHED_PAGES: a changed page itself (0 steps), then the
 *  pages that import a changed file, then further out. Only pages that open as they are (proof/privatepages.ts
 *  routeOfFile: no dynamic or API routes); the home page is left out, since the check always opens it. Empty when the
 *  check is stopped. */
export async function pagesReached(project: string, changed: readonly string[], o: { signal?: AbortSignal; maxHops?: number; files?: Readonly<Record<string, string>> } = {}): Promise<ReachedPage[]> {
  if (o.signal?.aborted || !changed.length) return [];
  const files = o.files ?? liveCode(project);
  if (o.signal?.aborted) return [];
  const own = changed.map((file) => ({ file, hops: 0, via: file }));
  const all = [...own.sort((a, b) => a.file.localeCompare(b.file)), ...reachedFiles(importGraph(files), changed, o.maxHops ?? MAX_HOPS)];
  const out: ReachedPage[] = [];
  const routes = new Set<string>();
  for (const r of all) {
    const route = routeOfFile(r.file);
    if (!route || route === "/" || routes.has(route)) continue;
    // A changed page the walk found must still be a file of the project (not deleted, not behind a link).
    if (r.hops === 0 && !(r.file in files)) continue;
    routes.add(route);
    out.push({ ...r, route });
    if (out.length >= MAX_REACHED_PAGES) break;
  }
  return o.signal?.aborted ? [] : out;
}
