import type { ByMykelMusicKit } from "./types/bymykel-music-kit";

export namespace GetMusicKits {
    export type Response = ByMykelMusicKit[];
    export type ErrorResponse = string;
}
