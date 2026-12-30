import type { ItemDetails, SellerRecord } from "./item-details";
import type { MaxRule, RefusalReason } from "./skin-in-progress";
import type { AuctionEnding, TradeStepName } from "./skin-step";

type AccountEntry = { at: number; accountId: number };
type ItemEntry = AccountEntry & { itemId: string; itemName: string | null };

export type SeenEntry = AccountEntry & { kind: "seen"; count: number; latestName: string };
export type ConnectionEntry = AccountEntry & { kind: "online" | "offline"; attempt: number | null };
export type PauseEntry = AccountEntry & { kind: "bidding_paused" | "bidding_resumed" };

export type DecidedEntry = ItemEntry & {
    kind: "approved" | "rejected" | "skipped";
    priceCents: number;
    recommendedPriceCents: number | null;
    maxCents: number;
    overMaxCents: number;
    rule: MaxRule;
    isAuction: boolean;
    endsAt: number | null;
    details: ItemDetails | null;
    seller: SellerRecord | null;
};

export type BidPlacedEntry = ItemEntry & {
    kind: "bid_placed";
    priceCents: number;
    isCounterBid: boolean;
    respondedInMs: number | null;
    endsAt: number | null;
};

export type BidRefusedEntry = ItemEntry & {
    kind: "bid_refused";
    priceCents: number;
    reason: RefusalReason;
    availableCents: number | null;
};

export type HighestBidEntry = ItemEntry & {
    kind: "leading" | "outbid";
    highestBidCents: number;
    numberOfBids: number | null;
    maxCents: number;
    endsAt: number;
};

export type AuctionEndedEntry = ItemEntry & { kind: AuctionEnding; priceCents: number | null; maxCents: number };

export type TradeEntry = ItemEntry & {
    kind: TradeStepName;
    priceCents: number | null;
    profitCents: number | null;
    until: number | null;
};

export type ActivityEntry =
    | SeenEntry
    | ConnectionEntry
    | PauseEntry
    | DecidedEntry
    | BidPlacedEntry
    | BidRefusedEntry
    | HighestBidEntry
    | AuctionEndedEntry
    | TradeEntry;

export type LoggedEntry = ActivityEntry & { id: string };
