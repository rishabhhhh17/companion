//! Ingestion module: walks project directories, respects .gitignore rules,
//! detects languages, and produces a catalog of files ready for parsing.

pub mod scanner;
pub mod detector;
pub mod inventory;

/// Result of an ingestion run.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct IngestResult {
    /// Total files discovered
    pub files_found: usize,
    /// Files successfully indexed
    pub files_indexed: usize,
    /// Files skipped (ignored, binary, unsupported)
    pub files_skipped: usize,
    /// Total entities extracted across all files
    pub entities_extracted: usize,
    /// Total relationships extracted
    pub relationships_extracted: usize,
}

/// Main entry point for ingesting a project directory.
///
/// Walks the directory tree, respects .gitignore, detects languages, and indexes every supported file into the graph. The
/// graph is rebuilt from scratch each time, so running it again never leaves old or doubled rows behind.
///
/// Two passes: first every file and what it defines, then (with every file known) imports between files and likely calls.
pub fn ingest(project_path: &str, db_path: &str) -> Result<IngestResult, Box<dyn std::error::Error>> {
    use crate::extract::{find_calls, find_defs, find_imports, resolve_import, understands, Def};
    use crate::graph::{Entity, EntityType, GraphStore, Relationship, RelationshipType};
    use std::collections::{HashMap, HashSet};

    let root = std::path::Path::new(project_path);
    let all_files = scanner::scan_files(project_path)?;
    let supported = detector::filter_supported(&all_files);
    let mut db = GraphStore::open(db_path)?;
    db.begin()?;
    db.clear()?;

    struct Indexed { rel: String, id: uuid::Uuid, language: String, content: String, defs: Vec<(Def, uuid::Uuid)> }
    let mut files: Vec<Indexed> = Vec::new();
    let mut entities = 0usize;
    for rel_path in &supported {
        // The scanner gives paths relative to the project: read them from the project, not from wherever this runs.
        let content = match std::fs::read_to_string(root.join(rel_path)) {
            Ok(c) => c,
            Err(_) => continue,   // binary or unreadable: counted as skipped
        };
        let rel = rel_path.to_string_lossy().replace('\\', "/");
        let language = detector::detect_language(rel_path, &content)?.unwrap_or_else(|| "Unknown".to_string());
        let id = db.store_file(&rel, &language, &content)?;
        entities += 1;
        let mut defs = Vec::new();
        for d in find_defs(&language, &content) {
            let eid = uuid::Uuid::new_v4();
            db.store_entity(Entity::new(eid, id, rel.clone(), d.kind.clone(), d.name.clone(), Some(d.line), None, None, &language, ""))?;
            entities += 1;
            defs.push((d, eid));
        }
        files.push(Indexed { rel, id, language, content, defs });
    }

    let known: HashSet<String> = files.iter().map(|f| f.rel.clone()).collect();
    let by_path: HashMap<&str, usize> = files.iter().enumerate().map(|(i, f)| (f.rel.as_str(), i)).collect();
    let mut relationships = 0usize;
    for f in &files {
        if !understands(&f.language) { continue; }
        // Imports: a file to a file, verified when the import resolves to a file in this project.
        let mut imported: Vec<usize> = Vec::new();
        for imp in find_imports(&f.language, &f.content) {
            for target in resolve_import(&f.language, &f.rel, &imp, &known) {
                let Some(&t) = by_path.get(target.as_str()) else { continue };
                if t == by_path[f.rel.as_str()] { continue; }
                db.store_relationship(Relationship::new(f.id, files[t].id, RelationshipType::Imports, f.rel.clone(), Some(imp.line), 1.0, true).with_metadata(&imp.spec))?;
                relationships += 1;
                if !imported.contains(&t) { imported.push(t); }
            }
        }
        // Likely calls: names defined in this file or in a file it imports, followed by `(`. A name defined in more than one of
        // those files links to each, at a lower confidence.
        let mut defined: HashMap<String, Vec<uuid::Uuid>> = HashMap::new();
        for &t in imported.iter().chain(std::iter::once(&by_path[f.rel.as_str()])) {
            for (d, eid) in &files[t].defs {
                if matches!(d.kind, EntityType::Function | EntityType::Method | EntityType::Class) { defined.entry(d.name.clone()).or_default().push(*eid); }
            }
        }
        let wanted: HashSet<String> = defined.keys().cloned().collect();
        let own: Vec<Def> = f.defs.iter().map(|(d, _)| d.clone()).collect();
        for (name, line) in find_calls(&f.content, &wanted, &own) {
            let targets = &defined[&name];
            let confidence = if targets.len() == 1 { 0.6 } else { 0.4 };
            for t in targets {
                db.store_relationship(Relationship::new(f.id, *t, RelationshipType::Calls, f.rel.clone(), Some(line), confidence, false).with_metadata(&name))?;
                relationships += 1;
            }
        }
    }
    db.commit()?;

    Ok(IngestResult {
        files_found: all_files.len(),
        files_indexed: files.len(),
        files_skipped: all_files.len() - files.len(),
        entities_extracted: entities,
        relationships_extracted: relationships,
    })
}
