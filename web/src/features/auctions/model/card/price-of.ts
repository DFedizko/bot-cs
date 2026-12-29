import type { SkinInProgress } from "../activity/skin-in-progress";

export const priceOf = ({ stage, priceCents, highestBid, openingPriceCents, step }: SkinInProgress): number | null => {
    const isRunning = stage === "bidding" && step !== "lost" && step !== "left" && step !== "not_joined";
    const bid = highestBid?.priceCents ?? openingPriceCents;
    return isRunning ? bid : (priceCents ?? bid);
};
