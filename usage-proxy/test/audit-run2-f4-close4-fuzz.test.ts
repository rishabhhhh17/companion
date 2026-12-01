// Security audit run 2, finding 4, close round 4: the random ordering fuzz of a delete racing the Dodo webhook, a small count in
// the normal suite. The full count (400 orderings of each shape) runs with `bun test ./test/audit-run2-f4-close4-fuzz.slow.ts`.
import { fuzzShapes } from "./f4-close4-fuzz.ts";

fuzzShapes(15, "fuzz");
