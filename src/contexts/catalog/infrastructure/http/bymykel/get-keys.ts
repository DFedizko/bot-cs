import type { ByMykelKey } from "./types/bymykel-key";

export namespace GetKeys {
    export type Response = ByMykelKey[];
    export type ErrorResponse = string;
}
