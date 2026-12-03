import type { ByMykelCollectible } from "./types/bymykel-collectible";

export namespace GetCollectibles {
    export type Response = ByMykelCollectible[];
    export type ErrorResponse = string;
}
