import type { Criterion } from "./criterion";
import type { MaxFor } from "./max-for";

export type WantedItemChanges = { maxFor?: MaxFor; criteria?: Array<Criterion> };
