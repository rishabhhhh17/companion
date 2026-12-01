//! Phase 2 end to end: index a small mixed project from another folder, then ask it questions.
use graphify::{ingest, GraphStore};
use std::fs;
use std::path::Path;

fn write(root: &Path, rel: &str, text: &str) {
    let p = root.join(rel);
    fs::create_dir_all(p.parent().unwrap()).unwrap();
    fs::write(p, text).unwrap();
}

fn project() -> tempfile::TempDir {
    let d = tempfile::tempdir().unwrap();
    let r = d.path();
    // web: page -> api -> db; util is imported by api and page.
    write(r, "web/db.ts", "export function query(sql: string) { return sql; }\n");
    write(r, "web/util.ts", "export const tidy = (s: string) => s.trim();\n");
    write(r, "web/api.ts", "import { query } from './db';\nimport { tidy } from \"./util\";\nexport async function getUser(id: string) {\n  return query(tidy(id));\n}\n");
    write(r, "web/page.tsx", "import {\n  getUser,\n} from './api';\nimport { tidy } from './util';\nexport default function Page() { return getUser(tidy('1')); }\n");
    // rust crate
    write(r, "core/src/main.rs", "mod store;\nuse crate::store::open;\nfn main() { open(); }\n");
    write(r, "core/src/store.rs", "pub fn open() {}\npub struct Store;\n");
    // python package
    write(r, "py/app/__init__.py", "");
    write(r, "py/app/models.py", "class User:\n    def save(self):\n        pass\n");
    write(r, "py/app/views.py", "from .models import User\n\ndef show():\n    return User()\n");
    // ignored and unsupported
    write(r, ".gitignore", "build/\n");
    write(r, "build/out.js", "import './web/db';\n");
    write(r, "README.md", "# hi\n");
    d
}

fn index(d: &tempfile::TempDir) -> (tempfile::TempDir, String) {
    let dbdir = tempfile::tempdir().unwrap();
    let db = dbdir.path().join("g.db").to_string_lossy().to_string();
    // Run from a folder that is not the project: Phase 1 read files relative to where it ran.
    std::env::set_current_dir(std::env::temp_dir()).unwrap();
    ingest(&d.path().to_string_lossy(), &db).unwrap();
    (dbdir, db)
}

#[test]
fn indexes_from_another_folder_and_answers() {
    let d = project();
    let (_keep, db) = index(&d);
    let g = GraphStore::open(&db).unwrap();

    assert!(g.has_file("web/api.ts").unwrap());
    assert!(!g.has_file("build/out.js").unwrap(), "gitignored files stay out");
    assert!(g.defs("README.md").unwrap().is_empty(), "a file graphify cannot read code from is listed, with no definitions");

    let defs: Vec<(String, String)> = g.defs("web/api.ts").unwrap().into_iter().map(|r| (r.kind, r.name)).collect();
    assert_eq!(defs, vec![("function".into(), "getUser".into())]);

    // Who uses db.ts: api imports it and likely calls query.
    let uses = g.uses("web/db.ts").unwrap();
    assert!(uses.iter().any(|u| u.file == "web/api.ts" && u.how == "imports" && u.line == Some(1)));
    assert!(uses.iter().any(|u| u.file == "web/api.ts" && u.how == "likely calls" && u.name.as_deref() == Some("query") && u.confidence < 1.0));

    // By name: who likely calls getUser.
    let by_name = g.uses("getUser").unwrap();
    assert_eq!(by_name.iter().map(|u| u.file.as_str()).collect::<Vec<_>>(), vec!["web/page.tsx"]);

    // Multi step: a change to db.ts reaches api (1 step) and page (2 steps, through api).
    let impact: Vec<(String, usize, String)> = g.impact("web/db.ts", 5).unwrap().into_iter().map(|r| (r.file, r.hops, r.via)).collect();
    assert_eq!(impact, vec![("web/api.ts".into(), 1, "web/db.ts".into()), ("web/page.tsx".into(), 2, "web/api.ts".into())]);
    assert_eq!(g.impact("web/db.ts", 1).unwrap().len(), 1, "hops limit the reach");
    assert!(g.impact("web/page.tsx", 5).unwrap().is_empty());

    // Rust and Python links resolve to real files.
    assert_eq!(g.impact("core/src/store.rs", 5).unwrap().iter().map(|r| r.file.as_str()).collect::<Vec<_>>(), vec!["core/src/main.rs"]);
    assert!(g.uses("open").unwrap().iter().any(|u| u.file == "core/src/main.rs"));
    assert_eq!(g.impact("py/app/models.py", 5).unwrap().iter().map(|r| r.file.as_str()).collect::<Vec<_>>(), vec!["py/app/views.py"]);
    assert!(g.uses("User").unwrap().iter().any(|u| u.file == "py/app/views.py" && u.line == Some(4)));
}

#[test]
fn indexing_again_replaces_instead_of_doubling() {
    let d = project();
    let (_keep, db) = index(&d);
    let first = { let g = GraphStore::open(&db).unwrap(); (g.entity_count().unwrap(), g.relationship_count().unwrap()) };
    ingest(&d.path().to_string_lossy(), &db).unwrap();
    let g = GraphStore::open(&db).unwrap();
    assert_eq!((g.entity_count().unwrap(), g.relationship_count().unwrap()), first);
    assert!(first.1 > 0);

    // A file removed from the project is gone after the next index.
    fs::remove_file(d.path().join("web/util.ts")).unwrap();
    ingest(&d.path().to_string_lossy(), &db).unwrap();
    let g = GraphStore::open(&db).unwrap();
    assert!(!g.has_file("web/util.ts").unwrap());
    assert!(g.uses("tidy").unwrap().is_empty());
}
