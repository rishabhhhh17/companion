//! Phase 2: what a file defines, what it imports, and which names it likely calls.
//!
//! Pattern based, not a full parser: definitions and imports are read from the shapes they almost always take, and a call is a
//! name followed by `(`. So imports that resolve to a real file in the project are "verified"; calls are only "likely" (a
//! comment or a string can mention a name), and they carry a lower confidence. Supported: TypeScript, JavaScript, Rust, Python.

use crate::graph::EntityType;
use regex::Regex;
use std::collections::HashSet;
use std::sync::OnceLock;

/// One thing a file defines.
#[derive(Debug, Clone, PartialEq)]
pub struct Def {
    pub kind: EntityType,
    pub name: String,
    /// 1 based.
    pub line: i32,
}

/// One import, as written (`./auth`, `crate::db::pool`, `.models`), with its line.
#[derive(Debug, Clone, PartialEq)]
pub struct Import {
    pub spec: String,
    pub line: i32,
    /// Python `from . import a, b`: the names, which may be modules of their own.
    pub names: Vec<String>,
}

fn re(cell: &'static OnceLock<Regex>, pattern: &str) -> &'static Regex {
    cell.get_or_init(|| Regex::new(pattern).expect("a valid pattern"))
}

fn line_at(content: &str, byte: usize) -> i32 {
    content[..byte].bytes().filter(|&b| b == b'\n').count() as i32 + 1
}

fn family(language: &str) -> &'static str {
    match language {
        "TypeScript" | "JavaScript" => "js",
        "Rust" => "rust",
        "Python" => "python",
        _ => "",
    }
}

/// True when graphify reads definitions and imports for this language.
pub fn understands(language: &str) -> bool {
    !family(language).is_empty()
}

/// What a file defines, in file order.
pub fn find_defs(language: &str, content: &str) -> Vec<Def> {
    static JS: OnceLock<Vec<(Regex, EntityType)>> = OnceLock::new();
    static RUST: OnceLock<Vec<(Regex, EntityType)>> = OnceLock::new();
    static PY: OnceLock<Vec<(Regex, EntityType)>> = OnceLock::new();
    let build = |list: &[(&str, EntityType)]| list.iter().map(|(p, k)| (Regex::new(p).expect("a valid pattern"), k.clone())).collect::<Vec<_>>();
    let rules = match family(language) {
        "js" => JS.get_or_init(|| build(&[
            (r"^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)", EntityType::Function),
            (r"^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)", EntityType::Class),
            (r"^\s*(?:export\s+)?(?:declare\s+)?interface\s+([A-Za-z_$][\w$]*)", EntityType::Interface),
            (r"^\s*(?:export\s+)?(?:declare\s+)?type\s+([A-Za-z_$][\w$]*)\s*(?:<[^=]*>)?\s*=", EntityType::TypeAlias),
            (r"^\s*(?:export\s+)?(?:declare\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)", EntityType::Enum),
            // const f = (a) => ..., const f = async x => ..., const f = function ...
            (r"^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*(?::[^=]+)?=>|[A-Za-z_$][\w$]*\s*=>)", EntityType::Function),
            (r"^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=", EntityType::Constant),
        ])),
        "rust" => RUST.get_or_init(|| build(&[
            (r#"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:const\s+)?(?:async\s+)?(?:unsafe\s+)?(?:extern\s+"[^"]*"\s+)?fn\s+([A-Za-z_]\w*)"#, EntityType::Function),
            (r"^\s*(?:pub(?:\([^)]*\))?\s+)?struct\s+([A-Za-z_]\w*)", EntityType::Class),
            (r"^\s*(?:pub(?:\([^)]*\))?\s+)?enum\s+([A-Za-z_]\w*)", EntityType::Enum),
            (r"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:unsafe\s+)?trait\s+([A-Za-z_]\w*)", EntityType::Interface),
            (r"^\s*(?:pub(?:\([^)]*\))?\s+)?type\s+([A-Za-z_]\w*)", EntityType::TypeAlias),
            (r"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:const|static)\s+(?:mut\s+)?([A-Za-z_]\w*)\s*:", EntityType::Constant),
            (r"^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+([A-Za-z_]\w*)", EntityType::Module),
        ])),
        "python" => PY.get_or_init(|| build(&[
            (r"^(?:async\s+)?def\s+([A-Za-z_]\w*)", EntityType::Function),
            (r"^\s+(?:async\s+)?def\s+([A-Za-z_]\w*)", EntityType::Method),
            (r"^\s*class\s+([A-Za-z_]\w*)", EntityType::Class),
        ])),
        _ => return vec![],
    };
    let mut out = Vec::new();
    for (i, text) in content.lines().enumerate() {
        // The first rule that matches a line wins (a `const f = () =>` is a function, not also a constant).
        if let Some((name, kind)) = rules.iter().find_map(|(r, k)| r.captures(text).map(|c| (c[1].to_string(), k.clone()))) {
            out.push(Def { kind, name, line: i as i32 + 1 });
        }
    }
    out
}

/// What a file imports, as written. Package imports are kept too; resolve_import drops what is not in the project.
pub fn find_imports(language: &str, content: &str) -> Vec<Import> {
    static JS_FROM: OnceLock<Regex> = OnceLock::new();
    static JS_BARE: OnceLock<Regex> = OnceLock::new();
    static JS_CALL: OnceLock<Regex> = OnceLock::new();
    static RS_MOD: OnceLock<Regex> = OnceLock::new();
    static RS_USE: OnceLock<Regex> = OnceLock::new();
    static PY_FROM: OnceLock<Regex> = OnceLock::new();
    static PY_IMPORT: OnceLock<Regex> = OnceLock::new();
    let mut out: Vec<Import> = Vec::new();
    let mut push = |spec: &str, at: usize, names: Vec<String>| out.push(Import { spec: spec.to_string(), line: line_at(content, at), names });
    match family(language) {
        "js" => {
            // `[^;'"]` also matches new lines, so a multi line `import {\n a,\n b\n} from "./x"` is one import.
            for c in re(&JS_FROM, r#"\b(?:import|export)\s+(?:type\s+)?[^;'"]*?\bfrom\s*['"]([^'"]+)['"]"#).captures_iter(content) { let m = c.get(1).unwrap(); push(m.as_str(), m.start(), vec![]); }
            for c in re(&JS_BARE, r#"(?m)^\s*import\s*['"]([^'"]+)['"]"#).captures_iter(content) { let m = c.get(1).unwrap(); push(m.as_str(), m.start(), vec![]); }
            for c in re(&JS_CALL, r#"\b(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)"#).captures_iter(content) { let m = c.get(1).unwrap(); push(m.as_str(), m.start(), vec![]); }
        }
        "rust" => {
            for c in re(&RS_MOD, r"(?m)^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+([A-Za-z_]\w*)\s*;").captures_iter(content) { let m = c.get(1).unwrap(); push(&format!("mod:{}", m.as_str()), m.start(), vec![]); }
            for c in re(&RS_USE, r"(?m)^\s*(?:pub(?:\([^)]*\))?\s+)?use\s+((?:crate|super|self)(?:::[A-Za-z_]\w*)*)").captures_iter(content) { let m = c.get(1).unwrap(); push(m.as_str(), m.start(), vec![]); }
        }
        "python" => {
            for c in re(&PY_FROM, r"(?m)^\s*from\s+(\.*[\w.]*)\s+import\s+\(?([^)\n]+)").captures_iter(content) {
                let m = c.get(1).unwrap();
                let names = c[2].split(',').map(|n| n.split_whitespace().next().unwrap_or("").to_string()).filter(|n| !n.is_empty() && n != "*").collect();
                push(m.as_str(), m.start(), names);
            }
            for c in re(&PY_IMPORT, r"(?m)^\s*import\s+([\w.]+(?:\s*,\s*[\w.]+)*)").captures_iter(content) {
                let m = c.get(1).unwrap();
                for part in m.as_str().split(',') { push(part.trim(), m.start(), vec![]); }
            }
        }
        _ => {}
    }
    out.sort_by_key(|i| i.line);
    out
}

fn norm(path: &str) -> String {
    let mut parts: Vec<&str> = Vec::new();
    for p in path.split('/') {
        match p { "" | "." => {} ".." => { parts.pop(); } x => parts.push(x) }
    }
    parts.join("/")
}

fn dir_of(rel: &str) -> &str { rel.rfind('/').map(|i| &rel[..i]).unwrap_or("") }

fn join(dir: &str, rest: &str) -> String { if dir.is_empty() { norm(rest) } else { norm(&format!("{dir}/{rest}")) } }

/// The project files an import points at (paths relative to the project root, `/` separated). Empty for a package, the
/// standard library, or anything not found in `known`.
pub fn resolve_import(language: &str, from: &str, imp: &Import, known: &HashSet<String>) -> Vec<String> {
    let first = |cands: Vec<String>| cands.into_iter().find(|c| known.contains(c)).into_iter().collect::<Vec<_>>();
    let spec = imp.spec.as_str();
    match family(language) {
        "js" => {
            if !spec.starts_with('.') { return vec![]; }
            let base = join(dir_of(from), spec);
            let mut cands = vec![base.clone()];
            // TypeScript ESM writes `./x.js` for the file x.ts.
            for (js, ts) in [(".js", &[".ts", ".tsx"][..]), (".jsx", &[".tsx"][..]), (".mjs", &[".mts"][..]), (".cjs", &[".cts"][..])] {
                if let Some(stem) = base.strip_suffix(js) { cands.extend(ts.iter().map(|t| format!("{stem}{t}"))); }
            }
            for ext in ["ts", "tsx", "js", "jsx", "mjs", "cjs", "mts", "cts"] { cands.push(format!("{base}.{ext}")); }
            for ext in ["ts", "tsx", "js", "jsx"] { cands.push(join(&base, &format!("index.{ext}"))); }
            first(cands)
        }
        "rust" => {
            let dir = dir_of(from);
            let file = from.rsplit('/').next().unwrap_or(from);
            // Where this file's child modules live: beside main.rs, lib.rs and mod.rs; in a folder named after any other file.
            let own = if matches!(file, "main.rs" | "lib.rs" | "mod.rs") { dir.to_string() } else { join(dir, file.trim_end_matches(".rs")) };
            if let Some(name) = spec.strip_prefix("mod:") {
                return first(vec![join(&own, &format!("{name}.rs")), join(&own, &format!("{name}/mod.rs"))]);
            }
            let mut segs: Vec<&str> = spec.split("::").collect();
            let start = match segs.first().copied() {
                Some("crate") => {
                    // The crate root: the nearest folder above this file that holds lib.rs or main.rs.
                    let mut d = dir.to_string();
                    loop {
                        if known.contains(&join(&d, "lib.rs")) || known.contains(&join(&d, "main.rs")) { break Some(d); }
                        if d.is_empty() { break None; }
                        d = dir_of(&d).to_string();
                    }
                }
                Some("self") => Some(own.clone()),
                Some("super") => Some(if matches!(file, "mod.rs") { dir_of(dir).to_string() } else { dir.to_string() }),
                _ => None,
            };
            let Some(start) = start else { return vec![] };
            segs.remove(0);
            // `use crate::a::b::c`: the longest path that is a file wins (c may be an item inside a/b.rs).
            for n in (1..=segs.len()).rev() {
                let path = segs[..n].join("/");
                let hit = first(vec![join(&start, &format!("{path}.rs")), join(&start, &format!("{path}/mod.rs"))]);
                if !hit.is_empty() { return hit; }
            }
            vec![]
        }
        "python" => {
            let dots = spec.chars().take_while(|&c| c == '.').count();
            let module = &spec[dots..];
            let base = if dots == 0 {
                String::new()
            } else {
                let mut d = dir_of(from).to_string();
                for _ in 1..dots { d = dir_of(&d).to_string(); }
                d
            };
            let as_path = |m: &str| -> Vec<String> {
                let p = m.replace('.', "/");
                vec![join(&base, &format!("{p}.py")), join(&base, &format!("{p}/__init__.py"))]
            };
            let mut out = Vec::new();
            if !module.is_empty() {
                out.extend(first(as_path(module)));
                // An absolute import may also sit beside the file (scripts run from their own folder).
                if out.is_empty() && dots == 0 {
                    let p = module.replace('.', "/");
                    out.extend(first(vec![join(dir_of(from), &format!("{p}.py")), join(dir_of(from), &format!("{p}/__init__.py"))]));
                }
            }
            // `from . import a, b` or `from .pkg import mod`: each name may be a module file of its own.
            for n in &imp.names {
                let sub = if module.is_empty() { n.clone() } else { format!("{module}.{n}") };
                for hit in first(as_path(&sub)) { if !out.contains(&hit) { out.push(hit); } }
            }
            out
        }
        _ => vec![],
    }
}

/// Words that look like calls but are the language itself.
const NOT_CALLS: &[&str] = &[
    "if", "for", "while", "switch", "catch", "return", "function", "typeof", "await", "new", "match", "loop", "fn", "def",
    "class", "print", "super", "self", "elif", "and", "or", "not", "in", "with", "assert", "lambda", "import", "require",
];

/// Names this file likely calls (a name followed by `(`), with the line, only for names in `wanted`. A line where the file
/// defines that same name is skipped, so `function save(` is not a call to save.
pub fn find_calls(content: &str, wanted: &HashSet<String>, own_defs: &[Def]) -> Vec<(String, i32)> {
    static CALL: OnceLock<Regex> = OnceLock::new();
    let defined_at: HashSet<(String, i32)> = own_defs.iter().map(|d| (d.name.clone(), d.line)).collect();
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for c in re(&CALL, r"([A-Za-z_$][\w$]*)\s*(?:::<[^>]*>)?\(").captures_iter(content) {
        let m = c.get(1).unwrap();
        let name = m.as_str();
        if NOT_CALLS.contains(&name) || !wanted.contains(name) { continue; }
        let line = line_at(content, m.start());
        if defined_at.contains(&(name.to_string(), line)) { continue; }
        if seen.insert((name.to_string(), line)) { out.push((name.to_string(), line)); }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn known(files: &[&str]) -> HashSet<String> { files.iter().map(|s| s.to_string()).collect() }
    fn names(d: &[Def]) -> Vec<(&str, EntityType)> { d.iter().map(|d| (d.name.as_str(), d.kind.clone())).collect() }

    #[test]
    fn ts_defs() {
        let src = "export async function login(u) {}\nexport default class Auth {}\ninterface Opts { a: number }\nexport type Id = string;\nconst enum Mode { A }\nexport const save = async (x: number): Promise<void> => {};\nconst tidy = x => x;\nexport const LIMIT = 5;\n  const inner = 3;\n";
        assert_eq!(names(&find_defs("TypeScript", src)), vec![
            ("login", EntityType::Function), ("Auth", EntityType::Class), ("Opts", EntityType::Interface), ("Id", EntityType::TypeAlias),
            ("Mode", EntityType::Enum), ("save", EntityType::Function), ("tidy", EntityType::Function), ("LIMIT", EntityType::Constant),
        ]);
        assert_eq!(find_defs("TypeScript", src)[1].line, 2);
    }

    #[test]
    fn rust_defs() {
        let src = "pub fn open() {}\npub(crate) async fn run() {}\nstruct Store;\npub enum Kind {}\npub trait Speak {}\ntype R = u8;\nconst MAX: u8 = 1;\npub mod graph;\n    fn helper(&self) {}\n";
        assert_eq!(names(&find_defs("Rust", src)), vec![
            ("open", EntityType::Function), ("run", EntityType::Function), ("Store", EntityType::Class), ("Kind", EntityType::Enum),
            ("Speak", EntityType::Interface), ("R", EntityType::TypeAlias), ("MAX", EntityType::Constant), ("graph", EntityType::Module),
            ("helper", EntityType::Function),
        ]);
    }

    #[test]
    fn python_defs() {
        let src = "def load():\n    pass\nclass User:\n    def save(self):\n        pass\nasync def fetch():\n    pass\n";
        assert_eq!(names(&find_defs("Python", src)), vec![("load", EntityType::Function), ("User", EntityType::Class), ("save", EntityType::Method), ("fetch", EntityType::Function)]);
    }

    #[test]
    fn unknown_language_has_nothing() {
        assert!(find_defs("Go", "func main() {}").is_empty());
        assert!(find_imports("Go", "import \"fmt\"").is_empty());
    }

    #[test]
    fn js_imports_including_multiline_and_require() {
        let src = "import React from 'react';\nimport {\n  a,\n  b,\n} from \"./util\";\nimport './styles.css';\nexport { x } from './x';\nconst db = require('../db');\nconst lazy = await import('./lazy');\nimport type { T } from './types';\n";
        let specs: Vec<(String, i32)> = find_imports("TypeScript", src).into_iter().map(|i| (i.spec, i.line)).collect();
        assert_eq!(specs, vec![
            ("react".into(), 1), ("./util".into(), 5), ("./styles.css".into(), 6), ("./x".into(), 7), ("../db".into(), 8), ("./lazy".into(), 9), ("./types".into(), 10),
        ]);
    }

    #[test]
    fn js_resolution() {
        let k = known(&["src/util.ts", "src/x/index.tsx", "db.js", "src/esm.ts"]);
        let r = |from: &str, spec: &str| resolve_import("TypeScript", from, &Import { spec: spec.into(), line: 1, names: vec![] }, &k);
        assert_eq!(r("src/app.ts", "./util"), vec!["src/util.ts"]);
        assert_eq!(r("src/app.ts", "./x"), vec!["src/x/index.tsx"]);
        assert_eq!(r("src/app.ts", "../db"), vec!["db.js"]);
        assert_eq!(r("src/app.ts", "./esm.js"), vec!["src/esm.ts"]);
        assert!(r("src/app.ts", "react").is_empty());
        assert!(r("src/app.ts", "./missing").is_empty());
    }

    #[test]
    fn rust_imports_and_resolution() {
        let k = known(&["src/main.rs", "src/graph/mod.rs", "src/graph/store.rs", "src/extract.rs", "src/graph/entities.rs"]);
        let main = "mod graph;\nmod extract;\nuse crate::graph::store::GraphStore;\nuse std::fs;\n";
        let imps = find_imports("Rust", main);
        assert_eq!(imps.iter().map(|i| i.spec.as_str()).collect::<Vec<_>>(), vec!["mod:graph", "mod:extract", "crate::graph::store::GraphStore"]);
        let all: Vec<Vec<String>> = imps.iter().map(|i| resolve_import("Rust", "src/main.rs", i, &k)).collect();
        assert_eq!(all, vec![vec!["src/graph/mod.rs".to_string()], vec!["src/extract.rs".to_string()], vec!["src/graph/store.rs".to_string()]]);
        let sup = Import { spec: "super::entities".into(), line: 1, names: vec![] };
        assert_eq!(resolve_import("Rust", "src/graph/store.rs", &sup, &k), vec!["src/graph/entities.rs"]);
    }

    #[test]
    fn python_imports_and_resolution() {
        let k = known(&["app/__init__.py", "app/models.py", "app/views.py", "app/db/__init__.py", "app/db/pool.py", "utils.py"]);
        let src = "import os, utils\nfrom .models import User\nfrom . import views\nfrom .db import pool\nfrom app.db import pool as p\n";
        let imps = find_imports("Python", src);
        let got: Vec<Vec<String>> = imps.iter().map(|i| resolve_import("Python", "app/views.py", i, &k)).collect();
        assert_eq!(got, vec![
            vec![] as Vec<String>,
            vec!["utils.py".to_string()],
            vec!["app/models.py".to_string()],
            vec!["app/views.py".to_string()],
            vec!["app/db/__init__.py".to_string(), "app/db/pool.py".to_string()],
            vec!["app/db/__init__.py".to_string(), "app/db/pool.py".to_string()],
        ]);
    }

    #[test]
    fn calls_skip_definitions_keywords_and_unwanted_names() {
        let src = "export function save(x) {\n  if (ok(x)) return save(x - 1);\n  log(x);\n}\nsave(3); helper (4);\n";
        let defs = find_defs("JavaScript", src);
        let wanted: HashSet<String> = ["save", "helper", "if"].iter().map(|s| s.to_string()).collect();
        assert_eq!(find_calls(src, &wanted, &defs), vec![("save".into(), 2), ("save".into(), 5), ("helper".into(), 5)]);
    }
}
