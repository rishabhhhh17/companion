//! Phase 2 queries over the graph: what a file defines, who uses a file or a name, and what a change to a file could reach.

use super::store::GraphStore;
use serde::Serialize;
use std::collections::{HashMap, HashSet, VecDeque};

/// One definition in a file.
#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct DefRow { pub kind: String, pub name: String, pub line: Option<i32> }

/// One use of a file or a name: who uses it, how, where, and how sure graphify is.
#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct UseRow {
    pub file: String,
    /// "imports" (verified: the import resolves to the file) or "likely calls" (a name followed by `(`).
    pub how: String,
    pub name: Option<String>,
    pub line: Option<i32>,
    pub confidence: f64,
}

/// One file a change could reach, and how far away it is: 1 means it imports the changed file itself.
#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct ImpactRow { pub file: String, pub hops: usize, pub via: String }

impl GraphStore {
    fn file_id(&self, path: &str) -> rusqlite::Result<Option<String>> {
        let mut st = self.conn.prepare("SELECT id FROM entities WHERE entity_type = 'File' AND file_path = ?1 LIMIT 1")?;
        let mut rows = st.query([path])?;
        Ok(match rows.next()? { Some(r) => Some(r.get(0)?), None => None })
    }

    /// True when this path is a file in the graph.
    pub fn has_file(&self, path: &str) -> rusqlite::Result<bool> { Ok(self.file_id(path)?.is_some()) }

    /// What a file defines, in file order.
    pub fn defs(&self, path: &str) -> rusqlite::Result<Vec<DefRow>> {
        let mut st = self.conn.prepare("SELECT entity_type, name, definition_line FROM entities WHERE file_path = ?1 AND entity_type != 'File' ORDER BY definition_line")?;
        let rows = st.query_map([path], |r| Ok(DefRow { kind: r.get::<_, String>(0)?.to_lowercase(), name: r.get(1)?, line: r.get(2)? }))?;
        rows.collect()
    }

    /// Who uses this file (imports it, or likely calls something defined in it), or, when it is not a file, who likely calls
    /// a definition with this name. Sorted by file, then line.
    pub fn uses(&self, target: &str) -> rusqlite::Result<Vec<UseRow>> {
        let sql = if self.has_file(target)? {
            "SELECT src.file_path, r.relationship_type, r.metadata, r.line_number, r.confidence
             FROM relationships r JOIN entities src ON src.id = r.source_id JOIN entities dst ON dst.id = r.target_id
             WHERE dst.file_path = ?1 AND src.file_path != ?1"
        } else {
            "SELECT src.file_path, r.relationship_type, r.metadata, r.line_number, r.confidence
             FROM relationships r JOIN entities src ON src.id = r.source_id JOIN entities dst ON dst.id = r.target_id
             WHERE dst.entity_type != 'File' AND dst.name = ?1"
        };
        let mut st = self.conn.prepare(sql)?;
        let rows = st.query_map([target], |r| {
            let kind: String = r.get(1)?;
            let meta: Option<String> = r.get(2)?;
            Ok(UseRow {
                file: r.get(0)?,
                how: if kind == "Imports" { "imports".into() } else { "likely calls".into() },
                name: if kind == "Imports" { None } else { meta },
                line: r.get(3)?,
                confidence: r.get(4)?,
            })
        })?;
        let mut out: Vec<UseRow> = rows.collect::<rusqlite::Result<_>>()?;
        out.sort_by(|a, b| (a.file.as_str(), a.line, a.how.as_str()).cmp(&(b.file.as_str(), b.line, b.how.as_str())));
        out.dedup();
        Ok(out)
    }

    /// Every file a change to `path` could reach through imports, nearest first, up to `max_hops` away. Only verified import
    /// links are followed, so each row is a real chain of imports; `via` is the file it reaches this one through.
    pub fn impact(&self, path: &str, max_hops: usize) -> rusqlite::Result<Vec<ImpactRow>> {
        // Who imports whom, as file paths: importer -> imported, read once.
        let mut st = self.conn.prepare(
            "SELECT src.file_path, dst.file_path FROM relationships r JOIN entities src ON src.id = r.source_id JOIN entities dst ON dst.id = r.target_id
             WHERE r.relationship_type = 'Imports'")?;
        let mut importers: HashMap<String, Vec<String>> = HashMap::new();
        for row in st.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))? {
            let (from, to) = row?;
            importers.entry(to).or_default().push(from);
        }
        let mut seen: HashSet<String> = HashSet::from([path.to_string()]);
        let mut queue: VecDeque<(String, usize)> = VecDeque::from([(path.to_string(), 0)]);
        let mut out = Vec::new();
        while let Some((file, hops)) = queue.pop_front() {
            if hops >= max_hops { continue; }
            let mut next = importers.get(&file).cloned().unwrap_or_default();
            next.sort();
            next.dedup();
            for n in next {
                if seen.insert(n.clone()) {
                    out.push(ImpactRow { file: n.clone(), hops: hops + 1, via: file.clone() });
                    queue.push_back((n, hops + 1));
                }
            }
        }
        Ok(out)
    }
}
