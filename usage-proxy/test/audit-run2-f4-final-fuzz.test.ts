// Security audit run 2, finding 4, final round (20 Nov 2026): the random ordering fuzz of a delete racing the Dodo webhook, with
// replays, sign outs and refunds mixed in, a small count in the normal suite. The full count (2000 orderings of each shape) runs
// with `bun test ./test/audit-run2-f4-final-fuzz.slow.ts`.
import { fuzzShapes } from "./f4-final-fuzz.ts";

fuzzShapes(12, "fuzz");
