import type { LoggedEntry } from "../activity/activity-entry";
import { formatAmount } from "@/shared/model/currency/format-amount";
import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { REFUSAL_WORDS } from "../card/refusal-words";
import { toSkinName } from "../card/to-skin-name";

const LOST_MARKETPLACE = "The bot lost the marketplace";
const FOUND_MARKETPLACE = "The bot is connected to the marketplace";

const priceWords = (priceCents: number | null) =>
    priceCents === null ? "" : ` for ${formatAmount(priceCents, COIN_CURRENCY)}`;

export function describeNews(entry: LoggedEntry): string | null {
    switch (entry.kind) {
        case "won":
            return `Won ${toSkinName(entry.itemName).fullName}${priceWords(entry.priceCents)}`;
        case "lost":
            return `Lost ${toSkinName(entry.itemName).fullName}`;
        case "bid_refused":
            return `Bid refused on ${toSkinName(entry.itemName).fullName}: ${REFUSAL_WORDS[entry.reason]}`;
        case "offline":
            return LOST_MARKETPLACE;
        case "online":
            return FOUND_MARKETPLACE;
        default:
            return null;
    }
}
