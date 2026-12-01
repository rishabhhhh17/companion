// Security audit run 2, finding 4, close round 4: the full random ordering fuzz of a delete racing the Dodo webhook, 400
// orderings of each shape. Not in the normal suite (it takes minutes). Run it with `bun test ./test/audit-run2-f4-close4-fuzz.slow.ts`.
import { fuzzShapes } from "./f4-close4-fuzz.ts";

fuzzShapes(400, "slow fuzz");
