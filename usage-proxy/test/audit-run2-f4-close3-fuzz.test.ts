// Security audit run 2, finding 4, close round 3: the random ordering fuzz, a small count in the normal suite.
// The full count (400 orderings of each shape) runs with `bun test ./test/audit-run2-f4-close3-fuzz.slow.ts`.
import { fuzzShapes } from "./f4-close3-fuzz.ts";

fuzzShapes(15, "fuzz");
