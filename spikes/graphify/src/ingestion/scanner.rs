//! File scanner: walks a directory tree, respects .gitignore rules,
//! and returns a list of all files in the project.
//!
//! Uses the `ignore` crate's walker for directory traversal and .gitignore support.

use std::path::{Path, PathBuf};

/// Scan a directory for files, respecting .gitignore rules.
///
/// Returns a sorted list of file paths relative to `root`. Uses the `ignore` crate's walker, so every .gitignore in the tree
/// counts (not only the top one), folder rules like `build/` work, and they apply even when the folder is not a git repo.
/// Hidden files and folders, and folders that are always generated (node_modules, target, __pycache__), are skipped.
pub fn scan_files(root: &str) -> Result<Vec<PathBuf>, Box<dyn std::error::Error>> {
    let root_path = Path::new(root);
    if !root_path.is_dir() {
        return Err(format!("Directory does not exist: {}", root).into());
    }
    const GENERATED: &[&str] = &["node_modules", "target", "__pycache__", "dist", "vendor"];
    let walker = ignore::WalkBuilder::new(root_path)
        .hidden(true)
        .git_ignore(true)
        .git_exclude(true)
        .require_git(false)
        .follow_links(false)
        .filter_entry(|e| !(e.file_type().map(|t| t.is_dir()).unwrap_or(false) && GENERATED.contains(&e.file_name().to_string_lossy().as_ref())))
        .build();
    let mut files = Vec::new();
    for entry in walker {
        let Ok(entry) = entry else { continue };
        if !entry.file_type().map(|t| t.is_file()).unwrap_or(false) { continue; }
        let rel = entry.path().strip_prefix(root_path).unwrap_or(entry.path()).to_path_buf();
        if is_ignored_file(&rel) { continue; }
        files.push(rel);
    }
    files.sort();
    Ok(files)
}

/// Check if a file should be skipped based on its path or name.
pub fn is_ignored_file(path: &Path) -> bool {
    let name = match path.file_name() {
        Some(n) => n.to_string_lossy().to_string(),
        None => return true,
    };

    // Skip common non-code files
    let skipped_extensions = [
        ".lock", ".log", ".tmp", ".tmpfile", ".swp", ".swo", ".DS_Store",
        ".gitkeep", ".gitattributes", ".editorconfig",
    ];
    if skipped_extensions.iter().any(|ext| name.ends_with(ext)) {
        return true;
    }

    // Skip lock files like package-lock.json, yarn.lock, etc.
    if name.ends_with("-lock.json") || name == "package-lock.json" {
        return true;
    }

    // Skip common non-code directories at any depth
    let path_str = path.to_string_lossy();
    let skipped_dirs = [
        "node_modules", ".next", "dist", "build", ".next", ".nuxt", "out",
        ".cache", ".turbo", ".venv", "__pycache__", ".cargo", "target",
        "node_modules", ".git",
    ];
    if skipped_dirs.iter().any(|d| path_str.contains(&format!("/{}", d))) {
        return true;
    }

    false
}

/// Get the file extension without the leading dot.
pub fn get_extension(path: &Path) -> Option<String> {
    path.extension()
        .map(|ext| ext.to_string_lossy().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::{File, create_dir_all};
    use std::io::Write;
    use tempfile::TempDir;

    #[test]
    fn test_scan_empty_dir() {
        let tmp = TempDir::new().unwrap();
        let result = scan_files(tmp.path().to_str().unwrap());
        assert!(result.is_ok());
        assert_eq!(result.unwrap().len(), 0);
    }

    #[test]
    fn test_scan_flat_files() {
        let tmp = TempDir::new().unwrap();
        let root = tmp.path();

        // Create some files
        File::create(root.join("a.txt")).unwrap();
        File::create(root.join("b.rs")).unwrap();
        File::create(root.join("c.py")).unwrap();
        // Create a subdirectory with a file - should still be found
        create_dir_all(root.join("sub")).unwrap();
        File::create(root.join("sub").join("d.rs")).unwrap();

        let result = scan_files(root.to_str().unwrap()).unwrap();
        assert_eq!(result.len(), 4);

        // Check that paths are relative
        for p in &result {
            assert!(!p.is_absolute());
        }
    }

    #[test]
    fn test_gitignore_respected() {
        let tmp = TempDir::new().unwrap();
        let root = tmp.path();

        // Create .gitignore
        File::create(root.join(".gitignore")).unwrap()
            .write_all(b"ignored.txt\nignored_dir/\n").unwrap();

        // Create files
        File::create(root.join("visible.txt")).unwrap();
        File::create(root.join("ignored.txt")).unwrap();
        create_dir_all(root.join("ignored_dir")).unwrap();
        File::create(root.join("ignored_dir").join("secret.txt")).unwrap();

        let result = scan_files(root.to_str().unwrap()).unwrap();
        assert!(result.iter().any(|p| p == "visible.txt"), "visible.txt should be found");
        assert!(!result.iter().any(|p| p == "ignored.txt"), "ignored.txt should be ignored");
        assert!(!result.iter().any(|p| p.starts_with("ignored_dir/")), "files in ignored_dir should be ignored");
    }

    #[test]
    fn test_is_ignored_file() {
        use std::path::Path;

        assert!(is_ignored_file(Path::new("package-lock.json")));
        assert!(is_ignored_file(Path::new("app.log")));
        assert!(!is_ignored_file(Path::new("main.rs")));
        assert!(!is_ignored_file(Path::new("main.py")));
        assert!(is_ignored_file(Path::new(".DS_Store")));
    }

    #[test]
    fn test_get_extension() {
        use std::path::Path;

        assert_eq!(get_extension(Path::new("main.rs")), Some("rs".to_string()));
        assert_eq!(get_extension(Path::new("main.py")), Some("py".to_string()));
        assert_eq!(get_extension(Path::new("main.js")), Some("js".to_string()));
        assert_eq!(get_extension(Path::new("Makefile")), None);
    }
}