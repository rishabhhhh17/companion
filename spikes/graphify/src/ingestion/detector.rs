//! Language detection: identifies the programming language of a file
//! based on its extension and shebang line.
//!
//! Phase 1 uses extension-based detection. Phase 2 can add shebang
//! detection and content-based heuristics.

/// Map of file extensions to language names.
const EXTENSION_MAP: &[(&str, &str)] = &[
    // JavaScript / TypeScript
    ("js", "JavaScript"),
    ("jsx", "JavaScript"),
    ("ts", "TypeScript"),
    ("tsx", "TypeScript"),
    ("mjs", "JavaScript"),
    ("cjs", "JavaScript"),
    // Python
    ("py", "Python"),
    ("pyi", "Python"),
    ("pyw", "Python"),
    // Java
    ("java", "Java"),
    // Go
    ("go", "Go"),
    // Rust
    ("rs", "Rust"),
    // Python
    ("py", "Python"),
    // PHP
    ("php", "PHP"),
    // C / C++
    ("c", "C"),
    ("h", "C"),
    ("cpp", "C++"),
    ("cc", "C++"),
    ("cxx", "C++"),
    ("hpp", "C++"),
    ("hh", "C++"),
    ("hxx", "C++"),
    // Ruby
    ("rb", "Ruby"),
    ("rbw", "Ruby"),
    ("rake", "Ruby"),
    ("gemspec", "Ruby"),
    // Swift
    ("swift", "Swift"),
    // Kotlin
    ("kt", "Kotlin"),
    ("kts", "Kotlin"),
    // Scala
    ("scala", "Scala"),
    // C#
    ("cs", "C#"),
    // PHP
    ("php", "PHP"),
    ("phtml", "PHP"),
    // Shell
    ("sh", "Shell"),
    ("bash", "Shell"),
    ("zsh", "Shell"),
    ("fish", "Shell"),
    // SQL
    ("sql", "SQL"),
    // HTML / CSS
    ("html", "HTML"),
    ("htm", "HTML"),
    ("css", "CSS"),
    ("scss", "CSS"),
    ("sass", "CSS"),
    ("less", "CSS"),
    // JSON / YAML / TOML / XML / INI
    ("json", "JSON"),
    ("yaml", "YAML"),
    ("yml", "YAML"),
    ("toml", "TOML"),
    ("xml", "XML"),
    ("ini", "INI"),
    ("cfg", "INI"),
    ("conf", "INI"),
    // Markdown / Text
    ("md", "Markdown"),
    ("mdx", "Markdown"),
    ("rst", "Markdown"),
    ("txt", "Text"),
    ("text", "Text"),
    ("rtf", "Text"),
    // Dockerfile
    ("dockerfile", "Dockerfile"),
    ("dockerignore", "Dockerfile"),
    // Makefile
    ("mk", "Makefile"),
    ("mkfile", "Makefile"),
    // Lua
    ("lua", "Lua"),
    // Perl
    ("pl", "Perl"),
    ("pm", "Perl"),
    ("t", "Perl"),
    // R
    ("r", "R"),
    ("R", "R"),
    // Dart
    ("dart", "Dart"),
    // Elixir
    ("ex", "Elixir"),
    ("exs", "Elixir"),
    // Elm
    ("elm", "Elm"),
    // Haskell
    ("hs", "Haskell"),
    ("lhs", "Haskell"),
    // Clojure
    ("clj", "Clojure"),
    ("cljs", "Clojure"),
    ("cljc", "Clojure"),
    // F#
    ("fs", "F#"),
    ("fsx", "F#"),
    ("fsi", "F#"),
    // Go
    ("go", "Go"),
    // Zig
    ("zig", "Zig"),
    // Nim
    ("nim", "Nim"),
    // V
    ("v", "V"),
    // Odin
    ("odin", "Odin"),
    // Carbon
    ("carbon", "Carbon"),
    // Mojo
    ("mojo", "Mojo"),
    // Move
    ("move", "Move"),
    // Cairo
    ("cairo", "Cairo"),
    // Solidity
    ("sol", "Solidity"),
    // Vyper
    ("vy", "Vyper"),
    // HCL / Terraform
    ("hcl", "HCL"),
    ("tf", "HCL"),
    // Nix
    ("nix", "Nix"),
    // Starlark
    ("bzl", "Starlark"),
    // Gherkin / Cucumber
    ("feature", "Gherkin"),
    // Protocol Buffers
    ("proto", "Protocol Buffers"),
    // GraphQL
    ("graphql", "GraphQL"),
    ("gql", "GraphQL"),
    // Makefile
    ("makefile", "Makefile"),
    ("makefile.mk", "Makefile"),
    // Dockerfile
    ("dockerfile", "Dockerfile"),
];

/// Detect the programming language of a file based on its path and content.
///
/// Returns `None` if the file type is not recognized.
pub fn detect_language(path: &std::path::Path, content: &str) -> Result<Option<String>, Box<dyn std::error::Error>> {
    // First check extension
    if let Some(ext) = path.extension() {
        let ext_str = ext.to_string_lossy().to_lowercase();
        if let Some(lang) = EXTENSION_MAP.iter().find(|(e, _)| e.to_lowercase() == ext_str).map(|(_, l)| *l) {
            return Ok(Some(lang.to_string()));
        }
    }

    // Fallback: check shebang line for scripts
    if let Some(lang) = detect_by_shebang(content) {
        return Ok(Some(lang.to_string()));
    }

    Ok(None)
}

/// Detect language from shebang line (e.g., "#!/usr/bin/env python3").
fn detect_by_shebang(content: &str) -> Option<&str> {
    let first_line = content.lines().next()?;
    let shebang = first_line.strip_prefix("#!")?;
    let shebang_lower = shebang.to_lowercase();

    if shebang_lower.contains("python") {
        return Some("Python");
    }
    if shebang_lower.contains("node") {
        return Some("JavaScript");
    }
    if shebang_lower.contains("ruby") {
        return Some("Ruby");
    }
    if shebang_lower.contains("perl") {
        return Some("Perl");
    }
    if shebang_lower.contains("php") {
        return Some("PHP");
    }
    if shebang_lower.contains("ruby") {
        return Some("Ruby");
    }
    if shebang_lower.contains("lua") {
        return Some("Lua");
    }
    if shebang_lower.contains("bash") || shebang_lower.contains("sh") {
        return Some("Shell");
    }
    if shebang_lower.contains("zsh") {
        return Some("Shell");
    }
    if shebang_lower.contains("fish") {
        return Some("Shell");
    }
    if shebang_lower.contains("python") {
        return Some("Python");
    }
    if shebang_lower.contains("python3") {
        return Some("Python");
    }

    None
}

/// Get all supported file extensions.
pub fn supported_extensions() -> Vec<&'static str> {
    EXTENSION_MAP.iter().map(|(ext, _)| *ext).collect()
}

/// Check if a file extension is supported.
pub fn is_supported_extension(ext: &str) -> bool {
    EXTENSION_MAP.iter().any(|(e, _)| e == &ext)
}

/// Filter a list of file paths to only those with supported extensions.
pub fn filter_supported(paths: &[std::path::PathBuf]) -> Vec<std::path::PathBuf> {
    paths.iter()
        .filter(|p| {
            if let Some(ext) = p.extension() {
                is_supported_extension(ext.to_string_lossy().to_lowercase().as_str())
            } else {
                false
            }
        })
        .cloned()
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn test_detect_by_extension() {
        assert_eq!(detect_language(std::path::Path::new("main.rs"), "fn main() {}").unwrap(), Some("Rust".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.py"), "print('hello')").unwrap(), Some("Python".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.js"), "console.log('hello')").unwrap(), Some("JavaScript".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.ts"), "const x: number = 1;").unwrap(), Some("TypeScript".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.go"), "package main\nfunc main() {}").unwrap(), Some("Go".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.java"), "public class Main {}").unwrap(), Some("Java".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.cpp"), "#include <iostream>").unwrap(), Some("C++".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.c"), "#include <stdio.h>").unwrap(), Some("C".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.rb"), "puts 'hello'").unwrap(), Some("Ruby".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.php"), "<?php echo 'hi'; ?>").unwrap(), Some("PHP".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.swift"), "print(\"hello\")").unwrap(), Some("Swift".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.kt"), "fun main() {}").unwrap(), Some("Kotlin".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.cs"), "class Program {}").unwrap(), Some("C#".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.rs"), "fn main() {}").unwrap(), Some("Rust".to_string()));
        assert_eq!(detect_language(std::path::Path::new("main.cpp"), "#include <iostream>").unwrap(), Some("C++".to_string()));
    }

    #[test]
    fn test_detect_unknown_extension() {
        // Unknown extension should return None
        assert_eq!(detect_language(std::path::Path::new("file.xyz"), "some content").unwrap(), None);
        assert_eq!(detect_language(std::path::Path::new("Makefile"), "all: build\n\ttest").unwrap(), None);
    }

    #[test]
    fn test_detect_by_shebang() {
        // Shebang detection for extensionless files
        assert_eq!(detect_language(std::path::Path::new("script"), "#!/usr/bin/env python3\nprint('hello')").unwrap(), Some("Python".to_string()));
        assert_eq!(detect_language(std::path::Path::new("script"), "#!/usr/bin/env node\nconsole.log('hello')").unwrap(), Some("JavaScript".to_string()));
        assert_eq!(detect_language(std::path::Path::new("script"), "#!/bin/bash\necho hello").unwrap(), Some("Shell".to_string()));
    }

    #[test]
    fn test_is_supported_extension() {
        assert!(is_supported_extension("rs"));
        assert!(is_supported_extension("py"));
        assert!(is_supported_extension("js"));
        assert!(is_supported_extension("ts"));
        assert!(!is_supported_extension("xyz"));
    }

    #[test]
    fn test_filter_supported() {
        let files = vec![
            std::path::PathBuf::from("main.rs"),
            std::path::PathBuf::from("main.py"),
            std::path::PathBuf::from("main.xyz"),
            std::path::PathBuf::from("main.js"),
        ];
        let result = filter_supported(&files);
        assert_eq!(result.len(), 3);
        assert!(result.iter().any(|p| *p == PathBuf::from("main.rs")));
        assert!(result.iter().any(|p| *p == PathBuf::from("main.py")));
        assert!(result.iter().any(|p| *p == PathBuf::from("main.js")));
        assert!(!result.iter().any(|p| *p == PathBuf::from("main.xyz")));
    }
}