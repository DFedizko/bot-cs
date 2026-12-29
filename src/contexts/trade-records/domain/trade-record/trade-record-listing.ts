import { CoinCents } from "./coin-cents";
import type { TradeRecordListedPayload } from "./events/trade-record-listed.event";

export type ListingProps = Omit<TradeRecordListedPayload, "factKey">;

export class TradeRecordListing {
    static of(reported: ListingProps): ListingProps {
        CoinCents.require("listed price", reported.listedCents);
        return { ...reported, listedReferenceCents: CoinCents.knownOrNull(reported.listedReferenceCents) };
    }
}
