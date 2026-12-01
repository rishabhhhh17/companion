//! Graph storage layer using SQLite.
//!
//! Provides persistent storage for entities and relationships with
//! full CRUD operations and querying capabilities.
//!
//! Phase 1 stores everything in SQLite. Phase 2+ can migrate to a
//! dedicated graph database if needed.

use rusqlite::{Connection, Result as RusqliteResult};

use super::entities::{Entity, EntityType};
use super::relationships::{Relationship, RelationshipType};

/// The graph store: a SQLite-backed store for entities and relationships.
pub struct GraphStore {
    pub(crate) conn: Connection,
}

impl GraphStore {
    /// Open or create the graph database at the given path.
    pub fn open(path: &str) -> Result<Self, Box<dyn std::error::Error>> {
        let conn = Connection::open(path)?;
        Self::init_schema(&conn)?;
        Ok(GraphStore { conn })
    }

    /// Initialize the database schema.
    fn init_schema(conn: &Connection) -> RusqliteResult<()> {
        conn.execute_batch(
            // Entities table
            "CREATE TABLE IF NOT EXISTS entities (
                id TEXT PRIMARY KEY,
                file_id TEXT NOT NULL,
                file_path TEXT NOT NULL,
                entity_type TEXT NOT NULL,
                name TEXT NOT NULL,
                definition_line INTEGER,
                definition_column INTEGER,
                end_line INTEGER,
                language TEXT NOT NULL,
                content_hash TEXT NOT NULL
            )",
        )?;

        // Relationships table
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS relationships (
                id TEXT PRIMARY KEY,
                source_id TEXT NOT NULL,
                target_id TEXT NOT NULL,
                relationship_type TEXT NOT NULL,
                file_path TEXT NOT NULL,
                line_number INTEGER,
                confidence REAL NOT NULL DEFAULT 1.0,
                is_statically_verified INTEGER NOT NULL DEFAULT 1,
                metadata TEXT
            )",
        )?;

        // Indexes for common queries
        conn.execute_batch(
            "CREATE INDEX IF NOT EXISTS idx_entities_file_id ON entities(file_id);
             CREATE INDEX IF NOT EXISTS idx_entities_type ON entities(entity_type);
             CREATE INDEX IF NOT EXISTS idx_entities_file_type ON entities(file_path, entity_type);
             CREATE INDEX IF NOT EXISTS idx_relationships_source ON relationships(source_id);
             CREATE INDEX IF NOT EXISTS idx_relationships_target ON relationships(target_id);
             CREATE INDEX IF NOT EXISTS idx_relationships_type ON relationships(relationship_type);
             CREATE INDEX IF NOT EXISTS idx_relationships_file ON relationships(file_path);",
        )?;

        Ok(())
    }

    /// Remove every entity and relationship (a fresh index replaces the old one whole).
    pub fn clear(&mut self) -> rusqlite::Result<()> {
        self.conn.execute_batch("DELETE FROM relationships; DELETE FROM entities;")
    }
    /// Start one transaction for a whole index run (fast, and a run that fails leaves the old graph as it was).
    pub fn begin(&mut self) -> rusqlite::Result<()> { self.conn.execute_batch("BEGIN") }
    pub fn commit(&mut self) -> rusqlite::Result<()> { self.conn.execute_batch("COMMIT") }

    /// Store (upsert) a file entity in the database.
    pub fn store_file(&mut self, file_path: &str, language: &str, content: &str) -> rusqlite::Result<uuid::Uuid> {
        use sha2::{Sha256, Digest};

        let mut hasher = Sha256::new();
        hasher.update(content.as_bytes());
        let content_hash = format!("{:x}", hasher.finalize());

        let entity_id = uuid::Uuid::new_v4();
        let file_id = entity_id; // Use UUID as both entity ID and file_id for file entities

        self.conn.execute(
            "INSERT OR REPLACE INTO entities (id, file_id, file_path, entity_type, name, definition_line, definition_column, end_line, language, content_hash)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            rusqlite::params![
                entity_id.to_string(),
                file_id.to_string(),
                file_path,
                "File",
                file_path.split('/').last().unwrap_or(file_path).to_string(),
                None::<i32>,
                None::<i32>,
                None::<i32>,
                language,
                content_hash,
            ],
        )?;

        Ok(entity_id)
    }

    /// Store an entity in the database.
    pub fn store_entity(&mut self, entity: Entity) -> rusqlite::Result<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO entities (id, file_id, file_path, entity_type, name, definition_line, definition_column, end_line, language, content_hash)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            rusqlite::params![
                entity.id.to_string(),
                entity.file_id.to_string(),
                entity.file_path,
                format!("{:?}", entity.entity_type),
                entity.name,
                entity.definition_line,
                entity.definition_column,
                entity.end_line,
                entity.language,
                entity.content_hash,
            ],
        )?;
        Ok(())
    }

    /// Store a relationship in the database.
    pub fn store_relationship(&mut self, relationship: Relationship) -> rusqlite::Result<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO relationships (id, source_id, target_id, relationship_type, file_path, line_number, confidence, is_statically_verified, metadata)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            rusqlite::params![
                relationship.id.to_string(),
                relationship.source_id.to_string(),
                relationship.target_id.to_string(),
                format!("{:?}", relationship.relationship_type),
                relationship.file_path,
                relationship.line_number,
                relationship.confidence,
                relationship.is_statically_verified as i32,
                relationship.metadata,
            ],
        )?;
        Ok(())
    }

    /// Get an entity by its ID.
    pub fn get_entity(&self, id: &uuid::Uuid) -> rusqlite::Result<Option<Entity>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, file_id, file_path, entity_type, name, definition_line, definition_column, end_line, language, content_hash
             FROM entities WHERE id = ?1"
        )?;
        let rows = stmt.query_map([id.to_string()], |row| {
            let id_str: String = row.get(0)?;
            let id = uuid::Uuid::parse_str(&id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "id".into(), rusqlite::types::Type::Text))?;
            let file_id_str: String = row.get(1)?;
            let file_id = uuid::Uuid::parse_str(&file_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "file_id".into(), rusqlite::types::Type::Text))?;
            let file_path: String = row.get(2)?;
            let entity_type_str: String = row.get(3)?;
            let entity_type = parse_entity_type(&entity_type_str);
            let name: String = row.get(4)?;
            let definition_line: Option<i32> = row.get(5)?;
            let definition_column: Option<i32> = row.get(6)?;
            let end_line: Option<i32> = row.get(7)?;
            let language: String = row.get(8)?;
            let content_hash: String = row.get(9)?;
            Ok(Entity {
                id,
                file_id,
                file_path,
                entity_type,
                name,
                definition_line,
                definition_column,
                end_line,
                language,
                content_hash,
            })
        })?;
        let results: Vec<Entity> = rows.collect::<rusqlite::Result<Vec<_>>>()?;
        Ok(results.into_iter().next())
    }

    /// Find entities by file path.
    pub fn find_entities_by_file(&self, file_path: &str) -> rusqlite::Result<Vec<Entity>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, file_id, file_path, entity_type, name, definition_line, definition_column, end_line, language, content_hash
             FROM entities WHERE file_path = ?1 ORDER BY name"
        )?;
        let rows = stmt.query_map([file_path], |row| {
            let id_str: String = row.get(0)?;
            let id = uuid::Uuid::parse_str(&id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "id".into(), rusqlite::types::Type::Text))?;
            let file_id_str: String = row.get(1)?;
            let file_id = uuid::Uuid::parse_str(&file_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "file_id".into(), rusqlite::types::Type::Text))?;
            let file_path: String = row.get(2)?;
            let entity_type_str: String = row.get(3)?;
            let entity_type = parse_entity_type(&entity_type_str);
            let name: String = row.get(4)?;
            let definition_line: Option<i32> = row.get(5)?;
            let definition_column: Option<i32> = row.get(6)?;
            let end_line: Option<i32> = row.get(7)?;
            let language: String = row.get(8)?;
            let content_hash: String = row.get(9)?;
            Ok(Entity {
                id,
                file_id,
                file_path,
                entity_type,
                name,
                definition_line,
                definition_column,
                end_line,
                language,
                content_hash,
            })
        })?;
        let results: Vec<Entity> = rows.collect::<rusqlite::Result<Vec<_>>>()?;
        Ok(results)
    }

    /// Get all relationships for an entity (as source or target).
    pub fn get_relationships_for_entity(&self, id: &uuid::Uuid) -> rusqlite::Result<Vec<Relationship>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, source_id, target_id, relationship_type, file_path, line_number, confidence, is_statically_verified, metadata
             FROM relationships WHERE source_id = ?1 OR target_id = ?1 ORDER BY relationship_type"
        )?;
        let rows = stmt.query_map([id.to_string()], |row| {
            let id_str: String = row.get(0)?;
            let id = uuid::Uuid::parse_str(&id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "id".into(), rusqlite::types::Type::Text))?;
            let source_id_str: String = row.get(1)?;
            let source_id = uuid::Uuid::parse_str(&source_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "source_id".into(), rusqlite::types::Type::Text))?;
            let target_id_str: String = row.get(2)?;
            let target_id = uuid::Uuid::parse_str(&target_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "target_id".into(), rusqlite::types::Type::Text))?;
            let relationship_type_str: String = row.get(3)?;
            let relationship_type = parse_relationship_type(&relationship_type_str);
            let file_path: String = row.get(4)?;
            let line_number: Option<i32> = row.get(5)?;
            let confidence: f64 = row.get(6)?;
            let is_statically_verified: bool = row.get::<usize, i32>(7)? != 0;
            let metadata: Option<String> = row.get(8)?;
            Ok(Relationship {
                id,
                source_id,
                target_id,
                relationship_type,
                file_path,
                line_number,
                confidence,
                is_statically_verified,
                metadata,
            })
        })?;
        let results: Vec<Relationship> = rows.collect::<rusqlite::Result<Vec<_>>>()?;
        Ok(results)
    }

    /// Get all entities in the graph.
    pub fn get_all_entities(&self) -> rusqlite::Result<Vec<Entity>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, file_id, file_path, entity_type, name, definition_line, definition_column, end_line, language, content_hash
             FROM entities ORDER BY file_path, name"
        )?;
        let rows = stmt.query_map([], |row| {
            let id_str: String = row.get(0)?;
            let id = uuid::Uuid::parse_str(&id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "id".into(), rusqlite::types::Type::Text))?;
            let file_id_str: String = row.get(1)?;
            let file_id = uuid::Uuid::parse_str(&file_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "file_id".into(), rusqlite::types::Type::Text))?;
            let file_path: String = row.get(2)?;
            let entity_type_str: String = row.get(3)?;
            let entity_type = parse_entity_type(&entity_type_str);
            let name: String = row.get(4)?;
            let definition_line: Option<i32> = row.get(5)?;
            let definition_column: Option<i32> = row.get(6)?;
            let end_line: Option<i32> = row.get(7)?;
            let language: String = row.get(8)?;
            let content_hash: String = row.get(9)?;
            Ok(Entity {
                id,
                file_id,
                file_path,
                entity_type,
                name,
                definition_line,
                definition_column,
                end_line,
                language,
                content_hash,
            })
        })?;
        let results: Vec<Entity> = rows.collect::<rusqlite::Result<Vec<_>>>()?;
        Ok(results)
    }

    /// Get all relationships in the graph.
    pub fn get_all_relationships(&self) -> rusqlite::Result<Vec<Relationship>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, source_id, target_id, relationship_type, file_path, line_number, confidence, is_statically_verified, metadata
             FROM relationships ORDER BY relationship_type, source_id, target_id"
        )?;
        let rows = stmt.query_map([], |row| {
            let id_str: String = row.get(0)?;
            let id = uuid::Uuid::parse_str(&id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "id".into(), rusqlite::types::Type::Text))?;
            let source_id_str: String = row.get(1)?;
            let source_id = uuid::Uuid::parse_str(&source_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "source_id".into(), rusqlite::types::Type::Text))?;
            let target_id_str: String = row.get(2)?;
            let target_id = uuid::Uuid::parse_str(&target_id_str).map_err(|_e| rusqlite::Error::InvalidColumnType(0usize, "target_id".into(), rusqlite::types::Type::Text))?;
            let relationship_type_str: String = row.get(3)?;
            let relationship_type = parse_relationship_type(&relationship_type_str);
            let file_path: String = row.get(4)?;
            let line_number: Option<i32> = row.get(5)?;
            let confidence: f64 = row.get(6)?;
            let is_statically_verified: bool = row.get::<usize, i32>(7)? != 0;
            let metadata: Option<String> = row.get(8)?;
            Ok(Relationship {
                id,
                source_id,
                target_id,
                relationship_type,
                file_path,
                line_number,
                confidence,
                is_statically_verified,
                metadata,
            })
        })?;
        let results: Vec<Relationship> = rows.collect::<rusqlite::Result<Vec<_>>>()?;
        Ok(results)
    }

    /// Get entity count.
    pub fn entity_count(&self) -> rusqlite::Result<i64> {
        let mut stmt = self.conn.prepare("SELECT COUNT(*) FROM entities")?;
        let count: i64 = stmt.query_row([], |row| row.get(0))?;
        Ok(count)
    }

    /// Get relationship count.
    pub fn relationship_count(&self) -> rusqlite::Result<i64> {
        let mut stmt = self.conn.prepare("SELECT COUNT(*) FROM relationships")?;
        let count: i64 = stmt.query_row([], |row| row.get(0))?;
        Ok(count)
    }
}

/// Parse an entity type from a string.
fn parse_entity_type(s: &str) -> EntityType {
    match s {
        "File" => EntityType::File,
        "Directory" => EntityType::Directory,
        "Function" => EntityType::Function,
        "Class" => EntityType::Class,
        "Method" => EntityType::Method,
        "Variable" => EntityType::Variable,
        "Module" => EntityType::Module,
        "Interface" => EntityType::Interface,
        "Enum" => EntityType::Enum,
        "TypeAlias" => EntityType::TypeAlias,
        "Constant" => EntityType::Constant,
        "Property" => EntityType::Property,
        "Event" => EntityType::Event,
        "Hook" => EntityType::Hook,
        "Decorator" => EntityType::Decorator,
        "Import" => EntityType::Import,
        "Export" => EntityType::Export,
        "TypeParameter" => EntityType::TypeParameter,
        "Other" => EntityType::Other,
        _ => EntityType::Other,
    }
}

/// Parse a relationship type from a string.
fn parse_relationship_type(s: &str) -> RelationshipType {
    match s {
        "Calls" => RelationshipType::Calls,
        "Imports" => RelationshipType::Imports,
        "Exports" => RelationshipType::Exports,
        "Extends" => RelationshipType::Extends,
        "Implements" => RelationshipType::Implements,
        "Uses" => RelationshipType::Uses,
        "DependsOn" => RelationshipType::DependsOn,
        "References" => RelationshipType::References,
        "DefinedIn" => RelationshipType::DefinedIn,
        "ReadsFrom" => RelationshipType::ReadsFrom,
        "WritesTo" => RelationshipType::WritesTo,
        "RoutesTo" => RelationshipType::RoutesTo,
        "Instantiates" => RelationshipType::Instantiates,
        "Overrides" => RelationshipType::Overrides,
        "Decorates" => RelationshipType::Decorates,
        "Annotates" => RelationshipType::Annotates,
        "RelatedTo" => RelationshipType::RelatedTo,
        _ => RelationshipType::RelatedTo,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    #[test]
    fn test_store_and_retrieve_entity() {
        let tmp = TempDir::new().unwrap();
        let db_path = tmp.path().join("test.db").to_string_lossy().to_string();
        let mut store = GraphStore::open(&db_path).unwrap();

        let file_id = uuid::Uuid::new_v4();
        let entity = Entity {
            id: uuid::Uuid::new_v4(),
            file_id,
            file_path: "/test/src/main.rs".to_string(),
            entity_type: EntityType::File,
            name: "main.rs".to_string(),
            definition_line: None,
            definition_column: None,
            end_line: None,
            language: "rust".to_string(),
            content_hash: "abc123".to_string(),
        };

        store.store_entity(entity.clone()).unwrap();

        let retrieved = store.get_entity(&entity.id).unwrap().unwrap();
        assert_eq!(retrieved.id, entity.id);
        assert_eq!(retrieved.name, entity.name);
        assert_eq!(retrieved.file_path, entity.file_path);
    }

    #[test]
    fn test_store_and_retrieve_relationship() {
        let tmp = TempDir::new().unwrap();
        let db_path = tmp.path().join("test.db").to_string_lossy().to_string();
        let mut store = GraphStore::open(&db_path).unwrap();

        let source_id = uuid::Uuid::new_v4();
        let target_id = uuid::Uuid::new_v4();

        let relationship = Relationship {
            id: uuid::Uuid::new_v4(),
            source_id,
            target_id,
            relationship_type: RelationshipType::Calls,
            file_path: "/test/src/main.rs".to_string(),
            line_number: Some(42),
            confidence: 0.95,
            is_statically_verified: true,
            metadata: None,
        };

        store.store_relationship(relationship.clone()).unwrap();

        let retrieved = store.get_relationships_for_entity(&source_id).unwrap();
        assert_eq!(retrieved.len(), 1);
        assert_eq!(retrieved[0].relationship_type, RelationshipType::Calls);
        assert_eq!(retrieved[0].target_id, target_id);
    }

    #[test]
    fn test_counts() {
        let tmp = TempDir::new().unwrap();
        let db_path = tmp.path().join("test.db").to_string_lossy().to_string();
        let mut store = GraphStore::open(&db_path).unwrap();

        // Add some entities
        let file_id = uuid::Uuid::new_v4();
        store.store_entity(Entity {
            id: uuid::Uuid::new_v4(),
            file_id,
            file_path: "/test/src/main.rs".to_string(),
            entity_type: EntityType::File,
            name: "main.rs".to_string(),
            definition_line: None,
            definition_column: None,
            end_line: None,
            language: "rust".to_string(),
            content_hash: "abc".to_string(),
        }).unwrap();

        assert_eq!(store.entity_count().unwrap(), 1);
        assert_eq!(store.relationship_count().unwrap(), 0);
    }
}