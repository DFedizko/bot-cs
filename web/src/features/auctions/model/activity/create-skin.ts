import type { SkinInProgress } from "./skin-in-progress";
import type { SkinStep } from "./skin-step";
import { stageOf } from "./stage-of";

type NewSkin = SkinStep & Pick<SkinInProgress, "itemId" | "itemName">;

export const createSkin = ({ itemId, itemName, step, at }: NewSkin): SkinInProgress => ({
    itemId,
    itemName,
    stage: stageOf(step),
    step,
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
    ladder: { bids: [], total: 0, ours: 0 },
    respondedInMs: null,
    refusal: null,
    priceCents: null,
    until: null,
});
