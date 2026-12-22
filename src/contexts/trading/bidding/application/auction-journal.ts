export type BidOutcome = "placed" | "rejected" | "failed";

export type ApprovedAuction = { auctionId: number; accountId: number; itemName: string; maxBid: number };

export type JournalBid = {
    auctionId: number;
    value: number;
    latencyMs: number;
    outcome: BidOutcome;
    highestBid?: number;
    bidderId?: number;
    endsAt?: number;
};

export type ConfirmedBid = { auctionId: number; value: number; bidderId: number; endsAt?: number };

export type AuctionChange = { auctionId: number; bidderId: number; value: number; endsAt: number };

export interface AuctionJournal {
    approved(auction: ApprovedAuction): void;
    bid(bid: JournalBid): void;
    confirmed(bid: ConfirmedBid): void;
    changed(change: AuctionChange): void;
    left(auctionId: number, reason: string): void;
    cancelled(auctionId: number): void;
}
