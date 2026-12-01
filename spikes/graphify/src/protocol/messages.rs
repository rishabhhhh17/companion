//! Request and response types for the JSON-RPC protocol.
//!
//! Defines the structured request and response types used for
//! communication between the knowledge graph engine and client
//! applications.

use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Request types for the JSON-RPC protocol.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum RequestType {
    /// Ingest a project into the knowledge graph.
    IngestProject,
    /// Query the knowledge graph.
    QueryGraph,
    /// Get entities by file path.
    GetEntitiesByFile,
    /// Get all entities.
    GetAllEntities,
    /// Get relationships for an entity.
    GetRelationships,
    /// Get entity count.
    EntityCount,
    /// Get relationship count.
    RelationshipCount,
}

/// Response types for JSON-RPC responses.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ResponseType {
    /// Ingestion result.
    IngestResult(serde_json::Value),
    /// Query result.
    QueryResult(serde_json::Value),
    /// Entities result.
    Entities(serde_json::Value),
    /// Relationships result.
    Relationships(serde_json::Value),
    /// Entity count result.
    EntityCount(i64),
    /// Relationship count result.
    RelationshipCount(i64),
}