import type { ItemDetails, SellerRecord } from "@/contexts/shared-kernel/events/item-details";
import type { ActivityKind, MaxRule, RefusalReason } from "../activity-entry";
import { EMPTY_LADDER, type BidLadder, type LadderBid } from "./bid-ladder";

export type SkinStage = "bidding" | "receiving" | "selling";

export type SkinInProgress = {
    itemId: string;
    itemName: string | null;
    stage: SkinStage;
    step: ActivityKind;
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
    refusal: { reason: RefusalReason; priceCents: number; availableCents: number | null } | null;
    priceCents: number | null;
    until: number | null;
};

export type FinishedSkin = {
    itemId: string;
    itemName: string | null;
    imageUrl: string | null;
    result: ActivityKind;
    priceCents: number | null;
    profitCents: number | null;
    endedAt: number;
};

export type OutcomeResult = "won" | "lost" | "left" | "sold";
export type Outcome = { itemId: string; result: OutcomeResult; at: number };
export type Connection = { isConnected: boolean; since: number; attempt: number | null };
export type CheckedMinute = { minute: number; count: number };

export type ActivityState = {
    connection: Connection | null;
    skins: readonly SkinInProgress[];
    finished: readonly FinishedSkin[];
    outcomes: readonly Outcome[];
    checked: readonly CheckedMinute[];
    lastMatchAt: number | null;
};

export const EMPTY_STATE: ActivityState = {
    connection: null,
    skins: [],
    finished: [],
    outcomes: [],
    checked: [],
    lastMatchAt: null,
};

export const blankSkin = (skin: Pick<SkinInProgress, "itemId" | "itemName" | "stage" | "step">, at: number) =>
    ({
        ...skin,
        stepAt: at,
        firstSeenAt: at,
        endsAt: null,
        openingPriceCents: null,
        recommendedPriceCents: null,
        maxCents: null,
        rule: null,
        seller: null,
        details: null,
        highestBid: null,
        ladder: EMPTY_LADDER,
        respondedInMs: null,
        refusal: null,
        priceCents: null,
        until: null,
    }) satisfies SkinInProgress;
