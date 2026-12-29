import type { ItemDetails, SellerRecord } from "./item-details";
import type { SkinStage, StepName } from "./skin-step";

export type Bidder = "us" | "other";
export type LadderBid = { priceCents: number; by: Bidder; at: number };
export type BidLadder = { bids: ReadonlyArray<LadderBid>; total: number; ours: number };
export type MaxRule = { type: "percentage" | "value"; value: string | number };
export type RefusalReason = "already_placed" | "blocked" | "locked" | "low_balance" | "refused" | "no_answer";
export type Refusal = { reason: RefusalReason; priceCents: number; availableCents: number | null };

export type SkinInProgress = {
    itemId: string;
    itemName: string | null;
    stage: SkinStage;
    step: StepName;
    stepAt: number;
    firstSeenAt: number;
    endsAt: number | null;
    openingPriceCents: number | null;
    recommendedPriceCents: number | null;
    maxCents: number | null;
    rule: MaxRule | null;
    seller: SellerRecord | null;
    details: ItemDetails | null;
    highestBid: LadderBid | null;
    ladder: BidLadder;
    respondedInMs: number | null;
    refusal: Refusal | null;
    priceCents: number | null;
    until: number | null;
};
