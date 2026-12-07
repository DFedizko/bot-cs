import type { ByMykelSticker } from "./types/bymykel-sticker";

export namespace GetStickers {
    export type Response = ByMykelSticker[];
    export type ErrorResponse = string;
}
