import type { ReadBiddingPauseResponse } from "./read-bidding-pause.response";

export interface AccountPauseDao {
    findByAccountId(accountId: number): Promise<ReadBiddingPauseResponse | undefined>;
}
