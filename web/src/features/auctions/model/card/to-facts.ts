import type { SellerRecord } from "../activity/item-details";
import type { SkinInProgress } from "../activity/skin-in-progress";
import { formatCoins } from "./format-coins";
import { formatDifference } from "./format-difference";
import { priceOf } from "./price-of";

export type Fact = { label: string; figure: string; note: string };

const PERCENT = 100;
const SIGN = /^[−+]/;
const NO_NOTE = "";
const NOT_GIVEN = "Not given";
const NO_DELIVERIES = "No deliveries yet";
const NO_ANSWER = "Not yet";

const describePrice = (skin: SkinInProgress, recommendedCents: number) => {
    const priceCents = priceOf(skin);
    if (priceCents === null) return NO_NOTE;
    const difference = formatDifference(priceCents, recommendedCents);
    const size = difference.replace(SIGN, "");
    if (size === difference) return "same as the price";
    return `price is ${size} ${priceCents < recommendedCents ? "below" : "above"}`;
};

const toRecommended = (skin: SkinInProgress): Fact => {
    const { recommendedPriceCents } = skin;
    if (!recommendedPriceCents) return { label: "Recommended", figure: NOT_GIVEN, note: NO_NOTE };
    return {
        label: "Recommended",
        figure: formatCoins(recommendedPriceCents),
        note: describePrice(skin, recommendedPriceCents),
    };
};

const toDelivery = (seller: SellerRecord | null): Fact => {
    if (!seller) return { label: "Seller delivers", figure: NOT_GIVEN, note: NO_NOTE };
    if (seller.deliveryRate === null) return { label: "Seller delivers", figure: NO_DELIVERIES, note: NO_NOTE };
    const minutes = seller.deliveryMinutes;
    return {
        label: "Seller delivers",
        figure: `${Number((seller.deliveryRate * PERCENT).toFixed(1))}%`,
        note: minutes === null ? NO_NOTE : `in ${Math.max(1, Math.round(minutes))} min on average`,
    };
};

export const toFacts = (skin: SkinInProgress): ReadonlyArray<Fact> => [
    toRecommended(skin),
    { label: "Bids", figure: String(skin.ladder.total), note: `${skin.ladder.ours} ours` },
    {
        label: "We answer in",
        figure: skin.respondedInMs === null ? NO_ANSWER : `${skin.respondedInMs} ms`,
        note: NO_NOTE,
    },
    toDelivery(skin.seller),
];
