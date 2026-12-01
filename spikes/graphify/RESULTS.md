# Results (1 Dec 2026)

Phase 1 (built with another model) indexed files only, and had two bugs, both fixed in Phase 2:

- It opened files relative to the folder it was run from, not the project, so `graphify init /some/other/project` could
  not read any file. It only worked when run from inside the project.
- Running `init` again added every row a second time.
- The scanner read only the top `.gitignore` and got folder rules like `build/` wrong; it now uses the `ignore` crate's
  walker (every `.gitignore`, works outside a git repo, skips node_modules, target, dist, vendor, __pycache__).

Phase 2 on real code (release build, M-series Mac):

| Project | Files | Definitions | Links | Time |
|---|---|---|---|---|
| Squibby engine (`runner/`, TypeScript) | 564 | 7,391 | 35,327 | 1.2 s |
| graphify itself (Rust) | 16 | 167 | 186 | under 0.1 s |

Checked by hand: `uses runner src/tokenReduce.ts` lists exactly the 3 files a plain text search finds importing it;
`impact` follows tokenReduce.ts -> messages loop -> engines.ts -> main.ts (23 files, up to 3+ steps); on graphify itself,
a change to `src/graph/entities.rs` reaches 6 files in 2 steps. A file not in the graph gives a plain message and exit 1.
