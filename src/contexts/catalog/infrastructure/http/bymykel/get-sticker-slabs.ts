import type { ByMykelSticker } from "./types/bymykel-sticker";

export namespace GetStickerSlabs {
    export type Response = ByMykelSticker[];
    export type ErrorResponse = string;
}
