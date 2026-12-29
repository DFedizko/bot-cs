import type { SkinInProgress } from "../activity/skin-in-progress";
import { isAuctionRunning } from "./is-auction-running";
import { toPriceNote } from "./to-price-note";

const OPENING = "opening price";
const OURS = "highest bid, ours";
const THEIRS = "highest bid, not ours";
const NOT_KNOWN = "price not known";

export function toPriceOwner(skin: SkinInProgress): string {
    if (!isAuctionRunning(skin)) return toPriceNote(skin, false);
    if (skin.highestBid) return skin.highestBid.by === "us" ? OURS : THEIRS;
    return skin.openingPriceCents === null ? NOT_KNOWN : OPENING;
}
