import type { SkinInProgress } from "../activity/skin-in-progress";
import type { StepName } from "../activity/skin-step";
import { formatDifference } from "./format-difference";
import { priceOf } from "./price-of";
import { REFUSAL_WORDS } from "./refusal-words";

const NOTE_OF_STEP: Partial<Record<StepName, string>> = {
    won: "final price",
    lost: "final price",
    left: "when we left",
    not_joined: "final price",
    awaiting_offer: "paid",
    offer_accepted: "paid",
    received: "paid",
    delivery_failed: "paid",
    purchase_disputed: "paid",
    purchase_cancelled: "paid",
};
const PRICE_NOT_KNOWN = "price not known";
const ASKING_PRICE = "asking price";
const SALE_PRICE = "sale price";
const OPENING_PRICE = "opening price";
const OUR_BID = "our bid";
const THEIR_BID = "another bidder's";
const NO_RECOMMENDED = "no rec. price";

const compare = (priceCents: number, recommendedCents: number | null) =>
    recommendedCents ? `${formatDifference(priceCents, recommendedCents)} vs rec.` : NO_RECOMMENDED;

export function toPriceNote(skin: SkinInProgress, isStale: boolean): string {
    const priceCents = priceOf(skin);
    if (priceCents === null) return PRICE_NOT_KNOWN;
    const known = NOTE_OF_STEP[skin.step];
    if (known) return known;
    if (skin.stage === "selling") return skin.step === "listed" ? ASKING_PRICE : SALE_PRICE;
    if (skin.step === "bid_refused" && skin.refusal) return REFUSAL_WORDS[skin.refusal.reason];
    if (!skin.highestBid && skin.stage === "bidding") return OPENING_PRICE;
    if (isStale && skin.highestBid) return skin.highestBid.by === "us" ? OUR_BID : THEIR_BID;
    return compare(priceCents, skin.recommendedPriceCents);
}
