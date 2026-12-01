//! Graph storage layer using SQLite.
//!
//! Provides persistent storage for entities and relationships with
//! full CRUD operations and querying capabilities.
//!
//! Phase 1 stores everything in SQLite. Phase 2+ can migrate to a
//! dedicated graph database if needed.

pub mod entities;
pub mod relationships;
pub mod store;
pub mod query;

pub use entities::{Entity, EntityType};
pub use relationships::{Relationship, RelationshipType};
pub use store::GraphStore;