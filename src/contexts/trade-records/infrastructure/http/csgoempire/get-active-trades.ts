import type { Trade } from "./get-trade";

export namespace GetActiveTrades {
    export interface Response {
        success: true;
        data: { deposits: Trade[]; withdrawals: Trade[] };
    }
    export type ErrorResponse = Record<string, never>;
    export type RateLimitResponse = "";
}
