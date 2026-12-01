//! Entity types for the knowledge graph.
//!
//! An entity represents any identifiable item in the codebase:
//! files, functions, classes, methods, variables, modules, etc.

use serde::{Serialize, Deserialize};
use uuid::Uuid;

/// The type of a code entity.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum EntityType {
    /// A source file
    File,
    /// A directory/folder
    Directory,
    /// A function or method
    Function,
    /// A class or struct
    Class,
    /// A method on a class/struct
    Method,
    /// A variable or field
    Variable,
    /// A module or namespace
    Module,
    /// An interface or trait
    Interface,
    /// An enum or enum variant
    Enum,
    /// A type alias or type definition
    TypeAlias,
    /// A constant or constant declaration
    Constant,
    /// A property or attribute
    Property,
    /// An event or event handler
    Event,
    /// A hook or lifecycle method
    Hook,
    /// A decorator or annotation
    Decorator,
    /// Import or import statement
    Import,
    /// Export statement
    Export,
    /// A type parameter or generic parameter
    TypeParameter,
    /// Other uncategorized entity
    Other,
}

/// Represents a single entity in the knowledge graph.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Entity {
    /// Unique identifier for this entity
    pub id: Uuid,
    /// The file this entity belongs to (file_id for File entities themselves)
    pub file_id: Uuid,
    /// The file path this entity belongs to (for easier querying)
    pub file_path: String,
    /// The type of entity
    pub entity_type: EntityType,
    /// The name of the entity (function name, class name, variable name, etc.)
    pub name: String,
    /// The line number where this entity is defined (1-indexed)
    pub definition_line: Option<i32>,
    /// The column number where this entity starts (1-indexed)
    pub definition_column: Option<i32>,
    /// The end line number of this entity
    pub end_line: Option<i32>,
    /// The programming language of the file this entity belongs to
    pub language: String,
    /// Hash of the source code for this entity (for change detection)
    pub content_hash: String,
}

impl Entity {
    /// Create a new entity.
    pub fn new(
        id: Uuid,
        file_id: Uuid,
        file_path: String,
        entity_type: EntityType,
        name: String,
        definition_line: Option<i32>,
        definition_column: Option<i32>,
        end_line: Option<i32>,
        language: &str,
        content_hash: &str,
    ) -> Self {
        Entity {
            id,
            file_id,
            file_path,
            entity_type,
            name,
            definition_line,
            definition_column,
            end_line,
            language: language.to_string(),
            content_hash: content_hash.to_string(),
        }
    }
}