//! Inventory module: tracks file hashes, modification times, and change detection
//! for incremental indexing.

use std::collections::HashMap;
use std::path::Path;
use std::time::SystemTime;

/// Represents a saved snapshot of a file's state at last indexing.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct FileSnapshot {
    /// Path relative to project root
    pub path: String,
    /// SHA-256 hash of file content
    pub content_hash: String,
    /// File size in bytes
    pub size: u64,
    /// Last modification time
    pub modified_time: u64,
}

/// Inventory of all indexed files and their snapshots.
#[derive(Debug, Clone, Default)]
pub struct FileInventory {
    /// Map from relative path to snapshot
    pub files: HashMap<String, FileSnapshot>,
}

/// Create a new empty inventory.
pub fn new_inventory() -> FileInventory {
    FileInventory {
        files: HashMap::new(),
    }
}

/// Check if a file has changed since it was last indexed.
///
/// Returns `true` if the file is new or has changed, `false` if it's unchanged.
pub fn is_changed(inventory: &FileInventory, path: &Path, content_hash: &str, size: u64, mtime: u64) -> bool {
    let path_str = path.to_string_lossy().to_string();
    
    match inventory.files.get(&path_str) {
        None => true, // New file
        Some(snapshot) => {
            // Check if content hash or size changed
            if snapshot.content_hash != content_hash || snapshot.size != size {
                return true;
            }
            // Check modification time as a quick heuristic
            if snapshot.modified_time != mtime {
                return true;
            }
            false // Unchanged
        }
    }
}

/// Record a file snapshot in the inventory.
pub fn record_snapshot(inventory: &mut FileInventory, path: &Path, content_hash: &str, size: u64, mtime: u64) {
    let path_str = path.to_string_lossy().to_string();
    inventory.files.insert(path_str, FileSnapshot {
        path: path.to_string_lossy().to_string(),
        content_hash: content_hash.to_string(),
        size,
        modified_time: mtime,
    });
}

/// Remove a file from the inventory (e.g., if it was deleted).
pub fn remove_snapshot(inventory: &mut FileInventory, path: &Path) {
    let path_str = path.to_string_lossy().to_string();
    inventory.files.remove(&path_str);
}

/// Get the current modification time of a file in milliseconds since epoch.
pub fn get_modification_time(path: &Path) -> Result<u64, Box<dyn std::error::Error>> {
    let metadata = std::fs::metadata(path)
        .map_err(|e| format!("Failed to get metadata for {:?}: {}", path, e))?;
    Ok(metadata.modified()?.duration_since(SystemTime::UNIX_EPOCH)?.as_millis() as u64)
}

/// Compute SHA-256 hash of file content.
pub fn compute_file_hash(content: &[u8]) -> String {
    use sha2::{Sha256, Digest};
    let mut hasher = Sha256::new();
    hasher.update(content);
    format!("{:x}", hasher.finalize())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::File;
    use std::io::Write;
    use tempfile::TempDir;

    #[test]
    fn test_is_changed_new_file() {
        let inventory = new_inventory();
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("test.txt");
        File::create(&path).unwrap().write_all(b"hello").unwrap();
        
        assert!(is_changed(&inventory, &path, "abc123", 5, 1000));
    }

    #[test]
    fn test_is_changed_unchanged() {
        let mut inventory = new_inventory();
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("test.txt");
        File::create(&path).unwrap().write_all(b"hello").unwrap();
        
        // Record initial snapshot
        record_snapshot(&mut inventory, &path, "abc123", 5, 1000);
        
        // Same hash, size, and mtime -> not changed
        assert!(!is_changed(&inventory, &path, "abc123", 5, 1000));
    }

    #[test]
    fn test_is_changed_content_changed() {
        let mut inventory = new_inventory();
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("test.txt");
        File::create(&path).unwrap().write_all(b"hello").unwrap();
        
        // Record initial snapshot
        record_snapshot(&mut inventory, &path, "abc123", 5, 1000);
        
        // Same hash, size, different mtime -> changed
        assert!(is_changed(&inventory, &path, "abc123", 5, 2000));
    }

    #[test]
    fn test_is_changed_size_changed() {
        let mut inventory = new_inventory();
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("test.txt");
        File::create(&path).unwrap().write_all(b"hello").unwrap();
        
        // Record initial snapshot
        record_snapshot(&mut inventory, &path, "abc123", 5, 1000);
        
        // Different size -> changed
        assert!(is_changed(&inventory, &path, "abc123", 10, 1000));
    }

    #[test]
    fn test_record_and_remove_snapshot() {
        let mut inventory = new_inventory();
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("test.txt");
        let path_str = path.to_string_lossy().to_string();
        
        record_snapshot(&mut inventory, &path, "abc123", 5, 1000);
        
        // Verify it's tracked
        assert!(inventory.files.contains_key(&path_str));
        
        // Remove it
        remove_snapshot(&mut inventory, &path);
        
        // Verify it's gone
        assert!(!inventory.files.contains_key(&path_str));
    }

    #[test]
    fn test_compute_file_hash_deterministic() {
        let content = b"hello world";
        let hash1 = compute_file_hash(content);
        let hash2 = compute_file_hash(content);
        assert_eq!(hash1, hash2);
        assert_eq!(hash1.len(), 64); // SHA-256 produces 64 hex chars
    }

    #[test]
    fn test_compute_file_hash_different_content() {
        let hash1 = compute_file_hash(b"hello");
        let hash2 = compute_file_hash(b"world");
        assert_ne!(hash1, hash2);
    }

    #[test]
    fn test_get_modification_time() {
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("test.txt");
        File::create(&path).unwrap().write_all(b"hello").unwrap();
        
        let mtime = get_modification_time(&path).unwrap();
        assert!(mtime > 0);
    }
}