// Security audit run 2, finding 4, tombstone round, fix round 3: the full in memory random ordering fuzz, 2000 orderings of
// each shape (SEEDS to change it, SHAPES to pick shapes). Not in the normal suite (it takes a long time). Run it with
// `bun test ./test/audit-run2-f4-mem-fuzz.slow.ts`.
import { fuzzShapes } from "./f4-mem-fuzz.ts";

fuzzShapes(Number(process.env.SEEDS ?? 2000), "slow fuzz");
