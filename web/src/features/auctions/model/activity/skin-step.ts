export type SkinStage = "bidding" | "receiving" | "selling";

export const STEPS_IN_ORDER = {
    bidding: ["approved", "bid_placed", "bid_refused", "leading", "outbid", "lost", "left", "not_joined"],
    receiving: [
        "won",
        "bought",
        "awaiting_offer",
        "offer_accepted",
        "delivery_failed",
        "purchase_disputed",
        "purchase_cancelled",
        "received",
    ],
    selling: [
        "listed",
        "buyer_found",
        "sale_offer_cancelled",
        "sale_offer_sent",
        "sale_accepted",
        "held",
        "listing_cancelled",
        "sale_disputed",
        "sale_reversed",
        "credited",
    ],
} as const;

type StepsInOrder = typeof STEPS_IN_ORDER;

export type StepName = StepsInOrder[SkinStage][number];
export type TradeStepName = Exclude<StepsInOrder["receiving"][number], "won"> | StepsInOrder["selling"][number];
export type AuctionEnding = "won" | "lost" | "left" | "not_joined";
export type SkinStep = { step: StepName; at: number };
