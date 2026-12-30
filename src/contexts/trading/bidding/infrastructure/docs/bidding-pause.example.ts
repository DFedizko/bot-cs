import type { ReadBiddingPauseResponse } from "../../application/read-bidding-pause/read-bidding-pause.response";

export const BIDDING_PAUSED = { paused: true, since: 1_740_000_000_000 } as const satisfies ReadBiddingPauseResponse;

export const BIDDING_RUNNING = { paused: false, since: null } as const satisfies ReadBiddingPauseResponse;
