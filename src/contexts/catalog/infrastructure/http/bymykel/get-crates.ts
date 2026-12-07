import type { ByMykelCrate } from "./types/bymykel-crate";

export namespace GetCrates {
    export type Response = ByMykelCrate[];
    export type ErrorResponse = string;
}
