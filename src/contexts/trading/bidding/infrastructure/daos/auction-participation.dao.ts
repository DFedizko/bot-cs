import type { AuctionParticipationRow } from "./auction-participation.row";

export interface AuctionParticipationDao {
    findByAuctionId(auctionId: number): Promise<AuctionParticipationRow | undefined>;
    findByAccountId(accountId: number): Promise<AuctionParticipationRow[]>;
    findAll(): Promise<AuctionParticipationRow[]>;
    upsert(row: AuctionParticipationRow): Promise<void>;
    delete(auctionId: number): Promise<void>;
}
