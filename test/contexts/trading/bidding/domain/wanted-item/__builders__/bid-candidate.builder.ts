import { BidCandidate } from "@/contexts/trading/bidding/domain/wanted-item/bid-candidate";

export const bidCandidate = (
    overrides: Partial<{
        value: number;
        aboveRecommendedPercentage: string;
        referencePrice: number;
    }> = {},
): BidCandidate => {
    return new BidCandidate({
        value: overrides.value ?? 1000,
        aboveRecommendedPercentage: overrides.aboveRecommendedPercentage ?? "0",
        referencePrice: overrides.referencePrice ?? 1000,
    });
};
