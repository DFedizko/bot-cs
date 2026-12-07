import type { ByMykelHighlight } from "./types/bymykel-highlight";

export namespace GetHighlights {
    export type Response = ByMykelHighlight[];
    export type ErrorResponse = string;
}
