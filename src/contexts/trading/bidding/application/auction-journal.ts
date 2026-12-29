import type { BidRefusal } from "@/contexts/shared-kernel/events/bid-answered.event";

export type BidOutcome = "placed" | "rejected" | "failed";

export type ApprovedAuction = { auctionId: number; accountId: number; itemName: string; maxBid: number };

export type JournalBid = {
    auctionId: number;
    value: number;
    latencyMs: number;
    outcome: BidOutcome;
    refusal?: BidRefusal;
    highestBid?: number;
    bidderId?: number;
    endsAt?: number;
};

export type ConfirmedBid = { auctionId: number; value: number; bidderId: number; endsAt?: number };

export type UnaffordableBid = { auctionId: number; value: number; available: number };

export type AuctionChange = {
    auctionId: number;
    bidderId: number;
    value: number;
    endsAt: number;
    numberOfBids?: number;
};

export type ResumedAuction = {
    auctionId: number;
    accountId: number;
    itemName?: string;
    maxBid: number;
    endsAt: number;
    highestBid: number;
    bidderId: number;
    numberOfBids?: number;
};

export interface AuctionJournal {
    approved(auction: ApprovedAuction): void;
    resumed(auction: ResumedAuction): void;
    bid(bid: JournalBid): void;
    unaffordable(bid: UnaffordableBid): void;
    confirmed(bid: ConfirmedBid): void;
    changed(change: AuctionChange): void;
    left(auctionId: number, reason: string): void;
}
