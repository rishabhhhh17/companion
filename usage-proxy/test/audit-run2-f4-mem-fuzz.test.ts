// Security audit run 2, finding 4, tombstone round, fix round 3 (20 Nov 2026): the random ordering fuzz for the in memory
// store, a small count in the normal suite. The full count (2000 orderings of each shape) runs with
// `bun test ./test/audit-run2-f4-mem-fuzz.slow.ts`.
import { fuzzShapes } from "./f4-mem-fuzz.ts";

fuzzShapes(12, "fuzz");
