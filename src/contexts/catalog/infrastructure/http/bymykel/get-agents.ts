import type { ByMykelAgent } from "./types/bymykel-agent";

export namespace GetAgents {
    export type Response = ByMykelAgent[];
    export type ErrorResponse = string;
}
