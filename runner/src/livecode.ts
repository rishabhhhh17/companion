// The project's code as it is now, read on this Mac only (never sent): the review's "a removed file still used" (M57) and
// M128's pages a change reaches. Moved out of review/service.ts so the proof ladder can use it without the review.
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ignoredPath } from "./review/batcher.ts";
import { isEnvFile } from "./secretfiles.ts";

// html (M128): a plain site's pages, whose <script src> and <link href> count as imports.
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts|vue|svelte|astro|css|scss|sass|less|py|html?)$/i;
/** The project's code as it is now, for "a removed file still used": only code files, never a settings or key file,
 *  nothing ignored, no links followed, bounded in count and size. Read on this Mac only, never sent. */
export function liveCode(project: string, maxFiles = 3000, maxBytes = 300_000, maxTotal = 24_000_000): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0, total = 0;
  const walk = (dir: string, rel: string, depth: number) => {
    if (depth > 12 || n >= maxFiles) return;
    let names: string[];
    try { names = readdirSync(dir); } catch { return; }
    for (const name of names.sort()) {
      if (n >= maxFiles) return;
      const r = rel ? `${rel}/${name}` : name;
      if (ignoredPath(r) || isEnvFile(r)) continue;
      const p = join(dir, name);
      let st; try { st = lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) { walk(p, r, depth + 1); continue; }
      if (!st.isFile() || !CODE.test(name) || st.size > maxBytes || total + st.size > maxTotal) continue;
      try { out[r] = readFileSync(p, "utf8"); n++; total += st.size; } catch { /* unreadable: left out */ }
    }
  };
  walk(project, "", 0);
  return out;
}

