//! Relationship types for the knowledge graph.
//!
//! A relationship represents a connection between two entities in the codebase.
//! Examples: "Function A calls Function B", "File A imports File B",
//! "Class C extends Interface D".

use uuid::Uuid;
use serde::{Serialize, Deserialize};

/// The type of relationship between two entities.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum RelationshipType {
    /// Entity A calls entity B (function call, method invocation)
    Calls,
    /// Entity A imports entity B
    Imports,
    /// Entity A exports entity B
    Exports,
    /// Entity A extends (inherits from) entity B
    Extends,
    /// Entity A implements entity B (interface/abstract class)
    Implements,
    /// Entity A uses entity B (generic usage)
    Uses,
    /// Entity A depends on entity B (general dependency)
    DependsOn,
    /// Entity A references entity B (reference without direct call)
    References,
    /// Entity A is defined in entity B (e.g., function defined in file)
    DefinedIn,
    /// Entity A reads from entity B (e.g., reads a variable, reads from a DB table)
    ReadsFrom,
    /// Entity A writes to entity B (e.g., writes to a variable, writes to a DB table)
    WritesTo,
    /// Entity A routes to entity B (e.g., HTTP route to handler)
    RoutesTo,
    /// Entity A is instantiated from entity B (e.g., object instantiation)
    Instantiates,
    /// Entity A overrides entity B (method override)
    Overrides,
    /// Entity A decorates entity B (decorator pattern)
    Decorates,
    /// Entity A is annotated by entity B (annotation/attribute)
    Annotates,
    /// Generic "related to" relationship
    RelatedTo,
}

/// Represents a relationship between two entities in the knowledge graph.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Relationship {
    /// Unique identifier for this relationship
    pub id: Uuid,
    /// The source entity id
    pub source_id: Uuid,
    /// The target entity id
    pub target_id: Uuid,
    /// The type of relationship
    pub relationship_type: RelationshipType,
    /// The file where this relationship was found
    pub file_path: String,
    /// The line number where this relationship occurs (1-indexed)
    pub line_number: Option<i32>,
    /// Confidence score (0.0 to 1.0) - how confident we are this relationship is real
    pub confidence: f64,
    /// Whether this relationship was statically verified (true) or inferred (false)
    pub is_statically_verified: bool,
    /// Additional context or metadata as JSON
    pub metadata: Option<String>,
}

impl Relationship {
    /// Create a new relationship.
    pub fn new(
        source_id: Uuid,
        target_id: Uuid,
        relationship_type: RelationshipType,
        file_path: String,
        line_number: Option<i32>,
        confidence: f64,
        is_statically_verified: bool,
    ) -> Self {
        Relationship {
            id: Uuid::new_v4(),
            source_id,
            target_id,
            relationship_type,
            file_path,
            line_number,
            confidence,
            is_statically_verified,
            metadata: None,
        }
    }

    /// Set additional metadata for this relationship.
    pub fn with_metadata(mut self, metadata: &str) -> Self {
        self.metadata = Some(metadata.to_string());
        self
    }
}