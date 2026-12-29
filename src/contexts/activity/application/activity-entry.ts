import type { BidRefusal } from "@/contexts/shared-kernel/events/bid-answered.event";
import type { ItemDetails, SellerRecord } from "@/contexts/shared-kernel/events/item-details";

export type MaxRule = { type: "percentage" | "value"; value: string | number };

type AccountEntry = { at: number; accountId: number };
type ItemEntry = AccountEntry & { itemId: string; itemName: string | null };

export type SeenEntry = AccountEntry & { kind: "seen"; count: number; latestName: string };
export type ConnectionEntry = AccountEntry & { kind: "online" | "offline"; attempt: number | null };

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

export type RefusalReason = BidRefusal | "no_answer";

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

export type AuctionEndedEntry = ItemEntry & {
    kind: "won" | "lost" | "left" | "not_joined";
    priceCents: number | null;
    maxCents: number;
};

export type TradeKind =
    | "bought"
    | "awaiting_offer"
    | "offer_accepted"
    | "received"
    | "delivery_failed"
    | "purchase_disputed"
    | "purchase_cancelled"
    | "listed"
    | "buyer_found"
    | "sale_offer_sent"
    | "sale_accepted"
    | "sale_offer_cancelled"
    | "held"
    | "credited"
    | "listing_cancelled"
    | "sale_disputed"
    | "sale_reversed";

export type TradeEntry = ItemEntry & {
    kind: TradeKind;
    priceCents: number | null;
    profitCents: number | null;
    until: number | null;
};

export type ActivityEntry =
    | SeenEntry
    | ConnectionEntry
    | DecidedEntry
    | BidPlacedEntry
    | BidRefusedEntry
    | HighestBidEntry
    | AuctionEndedEntry
    | TradeEntry;

export type ActivityKind = ActivityEntry["kind"];
export type SkinEntry = Exclude<ActivityEntry, SeenEntry | ConnectionEntry>;
export type EntryOf<TKind extends ActivityKind> = Extract<ActivityEntry, { kind: TKind }>;

export type ActivityFact = { key: string; entry: ActivityEntry; alsoKnownAs?: string };
