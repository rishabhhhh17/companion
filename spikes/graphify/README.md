# Spike: graphify (a map of a codebase)

A small Rust command that reads a project and answers three questions about it:

- `defs`: what a file defines (functions, classes, types, constants).
- `uses`: who imports a file, or who likely calls a name.
- `impact`: every file a change to one file could reach through imports, several steps out, nearest first.

Why: the review's blast radius check (M118, `runner/src/blastradius.ts`) looks one step out. `impact` is the multi step
version the 23 Nov handoff asked for. It is also the first piece of the "context engine" in
`docs/research/squibby_product_strategy.md`: hand an agent only the files that matter.

Status: spike. Not wired into the app. Nothing here runs a model or touches the network.

## Use

```sh
cargo build --release
./target/release/graphify init ~/path/to/project      # index (again replaces the old index)
./target/release/graphify defs   ~/path/to/project src/auth.ts
./target/release/graphify uses   ~/path/to/project src/db.ts      # or a name: uses ... getUser
./target/release/graphify impact ~/path/to/project src/db.ts --hops 3
# add --json to any query for machine readable output
```

The graph is kept outside the project, never in the person's folder: `$GRAPHIFY_HOME`, or `~/Library/Caches/graphify`
on a Mac, one file per project. `--db FILE` picks another file.

## How sure it is

- **Imports are verified:** a link is stored only when the import resolves to a real file in the project
  (TypeScript/JavaScript relative imports incl. `./x.js` for `x.ts` and `index` files; Rust `mod`, `use crate::`,
  `super::`, `self::`; Python absolute and relative imports, incl. `from . import x`).
- **Calls are only likely:** a name defined in the same file or an imported file, followed by `(`. A comment or a string
  can mention a name, so these carry confidence 0.6 (0.4 when the name is defined in more than one place).
- Pattern based, not a full parser: definitions are read from the shapes they almost always take.

Languages read for definitions and links: TypeScript, JavaScript, Rust, Python. Other supported files are listed with no
definitions.

## Known limits

- Rust code that names its own crate (`use graphify::...` from `main.rs` or `tests/`) is not linked yet.
- TypeScript path aliases (`@/lib/x` from tsconfig `paths`) and package imports are not followed.
- Calls through methods (`obj.save(`) match any definition named `save` in the imported files.

See RESULTS.md for what was measured.
