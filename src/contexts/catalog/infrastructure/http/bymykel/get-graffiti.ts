import type { ByMykelGraffiti } from "./types/bymykel-graffiti";

export namespace GetGraffiti {
    export type Response = ByMykelGraffiti[];
    export type ErrorResponse = string;
}
