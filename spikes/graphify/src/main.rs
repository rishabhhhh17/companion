//! graphify CLI.
//!
//!   graphify init <project> [--db FILE]                       index (or re-index) a project
//!   graphify defs <project> <file> [--json]                   what a file defines
//!   graphify uses <project> <file-or-name> [--json]           who imports a file, or likely calls a name
//!   graphify impact <project> <file> [--hops N] [--json]      every file a change could reach through imports
//!
//! The graph lives outside the project (never written into the person's folder): in $GRAPHIFY_HOME, or
//! ~/Library/Caches/graphify on a Mac (~/.cache/graphify elsewhere), one file per project. --db picks another file.

use graphify::GraphStore;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::process;

const USAGE: &str = "graphify - a map of a codebase: what each file defines, imports and likely calls

Usage:
  graphify init <project> [--db FILE]                    Index the project (again replaces the old index)
  graphify defs <project> <file> [--json]                What a file defines
  graphify uses <project> <file-or-name> [--json]        Who imports a file, or likely calls a name
  graphify impact <project> <file> [--hops N] [--json]   Every file a change could reach through imports (default 5 hops)
  graphify help

Imports that point at a real file in the project are verified. Calls are only likely: a name followed by '('.
Understands TypeScript, JavaScript, Rust and Python.";

struct Args { cmd: String, rest: Vec<String>, json: bool, db: Option<String>, hops: usize }

fn parse(mut raw: Vec<String>) -> Result<Args, String> {
    if raw.is_empty() { return Err(USAGE.into()); }
    let cmd = raw.remove(0);
    let (mut rest, mut json, mut db, mut hops) = (Vec::new(), false, None, 5usize);
    let mut it = raw.into_iter();
    while let Some(a) = it.next() {
        match a.as_str() {
            "--json" => json = true,
            "--db" => db = Some(it.next().ok_or("--db needs a file")?),
            "--hops" => hops = it.next().and_then(|h| h.parse().ok()).filter(|&h| h > 0).ok_or("--hops needs a number above 0")?,
            _ => rest.push(a),
        }
    }
    Ok(Args { cmd, rest, json, db, hops })
}

/// The project folder, made absolute and real, so the same project always maps to the same graph file.
fn project_dir(p: &str) -> Result<PathBuf, String> {
    let path = Path::new(p);
    if !path.is_dir() { return Err(format!("Not a folder: {p}")); }
    path.canonicalize().map_err(|e| format!("Could not open {p}: {e}"))
}

fn default_db(project: &Path) -> Result<PathBuf, String> {
    let base = if let Ok(h) = std::env::var("GRAPHIFY_HOME") { PathBuf::from(h) } else {
        let home = std::env::var("HOME").map_err(|_| "HOME is not set; pass --db FILE")?;
        if cfg!(target_os = "macos") { PathBuf::from(home).join("Library/Caches/graphify") } else { PathBuf::from(home).join(".cache/graphify") }
    };
    std::fs::create_dir_all(&base).map_err(|e| format!("Could not make {}: {e}", base.display()))?;
    let tag = format!("{:x}", Sha256::digest(project.to_string_lossy().as_bytes()));
    let name = project.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_else(|| "project".into());
    Ok(base.join(format!("{}-{}.db", name, &tag[..12])))
}

/// A file argument as the graph stores it: relative to the project, `/` separated. Accepts either form.
fn rel_file(project: &Path, f: &str) -> String {
    let p = Path::new(f);
    let rel = if p.is_absolute() {
        p.canonicalize().ok().and_then(|c| c.strip_prefix(project).ok().map(Path::to_path_buf)).unwrap_or_else(|| p.to_path_buf())
    } else { p.to_path_buf() };
    rel.to_string_lossy().trim_start_matches("./").replace('\\', "/")
}

fn run(a: Args) -> Result<(), String> {
    if matches!(a.cmd.as_str(), "help" | "--help" | "-h") { println!("{USAGE}"); return Ok(()); }
    let project = project_dir(a.rest.first().ok_or(USAGE)?)?;
    let db = match &a.db { Some(d) => PathBuf::from(d), None => default_db(&project)? };
    let db_str = db.to_string_lossy().to_string();
    let err = |e: Box<dyn std::error::Error>| e.to_string();
    if a.cmd == "init" || a.cmd == "index" {
        let r = graphify::ingest(&project.to_string_lossy(), &db_str).map_err(err)?;
        if a.json { println!("{}", serde_json::json!({ "db": db_str, "result": r })); return Ok(()); }
        println!("Indexed {}", project.display());
        println!("  Files found:    {}", r.files_found);
        println!("  Files indexed:  {}", r.files_indexed);
        println!("  Files skipped:  {}", r.files_skipped);
        println!("  Definitions:    {} (files included)", r.entities_extracted);
        println!("  Links:          {} (imports and likely calls)", r.relationships_extracted);
        println!("  Graph:          {db_str}");
        return Ok(());
    }
    if !db.exists() { return Err(format!("{} is not indexed yet. Run: graphify init {}", project.display(), project.display())); }
    let store = GraphStore::open(&db_str).map_err(err)?;
    let target = a.rest.get(1).ok_or(USAGE)?;
    let sql = |e: rusqlite::Error| e.to_string();
    match a.cmd.as_str() {
        "defs" => {
            let f = rel_file(&project, target);
            if !store.has_file(&f).map_err(sql)? { return Err(format!("{f} is not in the graph (not a supported file, ignored, or new since the last init)")); }
            let rows = store.defs(&f).map_err(sql)?;
            if a.json { println!("{}", serde_json::to_string(&rows).unwrap()); return Ok(()); }
            if rows.is_empty() { println!("{f} defines nothing graphify can read."); }
            for r in rows { println!("{:>5}  {:<10} {}", r.line.map(|l| l.to_string()).unwrap_or_default(), r.kind, r.name); }
        }
        "uses" => {
            let f = rel_file(&project, target);
            let key = if store.has_file(&f).map_err(sql)? { f } else { target.clone() };
            let rows = store.uses(&key).map_err(sql)?;
            if a.json { println!("{}", serde_json::to_string(&rows).unwrap()); return Ok(()); }
            if rows.is_empty() { println!("Nothing in the graph uses {key}."); }
            for r in rows {
                let at = r.line.map(|l| format!(":{l}")).unwrap_or_default();
                match r.name { Some(n) => println!("{}{at}  likely calls {n}", r.file), None => println!("{}{at}  imports it", r.file) }
            }
        }
        "impact" => {
            let f = rel_file(&project, target);
            if !store.has_file(&f).map_err(sql)? { return Err(format!("{f} is not in the graph (not a supported file, ignored, or new since the last init)")); }
            let rows = store.impact(&f, a.hops).map_err(sql)?;
            if a.json { println!("{}", serde_json::to_string(&rows).unwrap()); return Ok(()); }
            if rows.is_empty() { println!("No file imports {f}, so a change to it reaches no other file through imports."); return Ok(()); }
            println!("A change to {f} could reach {} file{}:", rows.len(), if rows.len() == 1 { "" } else { "s" });
            for r in rows { println!("  {} step{}  {}  (through {})", r.hops, if r.hops == 1 { " " } else { "s" }, r.file, r.via); }
        }
        other => return Err(format!("Unknown command: {other}\n\n{USAGE}")),
    }
    Ok(())
}

fn main() {
    let args = match parse(std::env::args().skip(1).collect()) { Ok(a) => a, Err(e) => { eprintln!("{e}"); process::exit(1) } };
    if let Err(e) = run(args) { eprintln!("{e}"); process::exit(1); }
}
