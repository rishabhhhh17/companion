//! JSON-RPC protocol for the knowledge graph.
//!
//! Defines the JSON-RPC 2.0 message types and request/response shapes
//! used for communication between the engine and client applications.
//!
//! Phase 1 (current): Basic types and request/response shapes.
//! Phase 2+: Full JSON-RPC 2.0 implementation with batch requests,
//! notifications, and error codes.

use serde::{Deserialize, Serialize};
use serde_json::Value;

/// JSON-RPC 2.0 request.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Request {
    pub jsonrpc: String,
    pub method: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub params: Option<Value>,
    pub id: Option<Value>,
}

/// JSON-RPC 2.0 response.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Response {
    pub jsonrpc: String,
    pub result: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<Error>,
    pub id: Option<Value>,
}

/// JSON-RPC error.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Error {
    pub code: i32,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<Value>,
}

impl Request {
    /// Create a new request.
    pub fn new(method: String, params: Option<Value>) -> Self {
        Request {
            jsonrpc: "2.0".to_string(),
            method,
            params,
            id: None,
        }
    }

    /// Create a new request with an ID.
    pub fn with_id(method: String, params: Option<Value>, id: Value) -> Self {
        Request {
            jsonrpc: "2.0".to_string(),
            method,
            params,
            id: Some(id),
        }
    }
}

impl Response {
    /// Create a successful response.
    pub fn ok(result: Value, id: Option<Value>) -> Self {
        Response {
            jsonrpc: "2.0".to_string(),
            result: Some(result),
            error: None,
            id,
        }
    }

    /// Create an error response.
    pub fn error(error: Error, id: Option<Value>) -> Self {
        Response {
            jsonrpc: "2.0".to_string(),
            result: None,
            error: Some(error),
            id,
        }
    }
}