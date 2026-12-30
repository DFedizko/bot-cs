import type { LoggedEntry } from "../activity/activity-entry";
import { formatAmount } from "@/shared/model/currency/format-amount";
import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { REFUSAL_WORDS } from "../card/refusal-words";
import { toSkinName } from "../card/to-skin-name";

const priceWords = (priceCents: number | null) =>
    priceCents === null ? "" : ` for ${formatAmount(priceCents, COIN_CURRENCY)}`;

export function describeNews(entry: LoggedEntry): string | null {
    switch (entry.kind) {
        case "won":
            return `Won ${toSkinName(entry.itemName).spokenName}${priceWords(entry.priceCents)}`;
        case "lost":
            return `Lost ${toSkinName(entry.itemName).spokenName}`;
        case "bid_refused":
            return `Bid refused on ${toSkinName(entry.itemName).spokenName}: ${REFUSAL_WORDS[entry.reason]}`;
        default:
            return null;
    }
}
