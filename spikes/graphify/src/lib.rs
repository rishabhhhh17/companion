//! graphify - Knowledge graph engine for codebases.
//!
//! This module provides the public API for ingesting code repositories,
//! extracting entities and relationships, and storing them in a persistent
//! knowledge graph for querying by AI coding assistants.
//!
//! # Phases
//!
//! Phase 1: repository ingestion, language detection, graph storage.
//! Phase 2 (current): definitions, imports between files and likely calls for TypeScript, JavaScript, Rust and Python
//! (extract.rs), and the queries `defs`, `uses` and `impact` (graph/query.rs).

pub mod ingestion;
pub mod graph;
pub mod extract;

// Re-export key types for convenience
pub use ingestion::IngestResult;
pub use graph::GraphStore;

/// High-level entry point: ingest a project directory into the knowledge graph.
///
/// # Parameters
/// * `project_path` - Path to the project root directory
/// * `db_path` - Path to the SQLite database file for graph storage
///
/// # Returns
/// Returns an `IngestResult` summarizing what was indexed.
pub fn ingest(project_path: &str, db_path: &str) -> Result<IngestResult, Box<dyn std::error::Error>> {
    ingestion::ingest(project_path, db_path)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_ingest_nonexistent_path() {
        let result = ingest("/nonexistent/path", "/tmp/test.db");
        assert!(result.is_err());
    }
}