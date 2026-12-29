import type { BiddingPauseRow } from "./bidding-pause.row";

export interface BiddingPauseDao {
    findAll(): Promise<BiddingPauseRow[]>;
    upsert(row: BiddingPauseRow): Promise<void>;
    delete(accountId: number): Promise<void>;
}
