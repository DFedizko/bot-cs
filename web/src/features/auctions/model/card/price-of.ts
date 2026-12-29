import type { SkinInProgress } from "../activity/skin-in-progress";
import { isAuctionRunning } from "./is-auction-running";

export const priceOf = (skin: SkinInProgress): number | null => {
    const bid = skin.highestBid?.priceCents ?? skin.openingPriceCents;
    return isAuctionRunning(skin) ? bid : (skin.priceCents ?? bid);
};
