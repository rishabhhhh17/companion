# Testing graphify

```sh
cd spikes/graphify
cargo test            # 31 unit tests (extract, detector, scanner, inventory) + 2 end to end (tests/phase2.rs)
```

`tests/phase2.rs` builds a small mixed project (TypeScript, Rust, Python, a `.gitignore`d folder, a README) in a temp
folder, indexes it while running from a different folder, and checks `defs`, `uses` (by file and by name), `impact`
(hops, `via`, the hop limit), and that indexing again replaces the old index instead of doubling it, including a file
deleted between runs.
