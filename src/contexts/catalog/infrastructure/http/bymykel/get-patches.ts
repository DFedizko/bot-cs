import type { ByMykelPatch } from "./types/bymykel-patch";

export namespace GetPatches {
    export type Response = ByMykelPatch[];
    export type ErrorResponse = string;
}
