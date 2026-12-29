import type { ActivityEntry, ActivityKind, EntryOf } from "../activity-entry";
import type { ActivityState } from "./activity-state";
import { applyAuctionEnd, applyBidPlaced, applyBidRefused, applyDecided, applyHighestBid } from "./apply-bidding";
import { applyConnection, applySeen } from "./apply-market";
import { applyTrade } from "./apply-trade";

type ApplyEntry = { [TKind in ActivityKind]: (state: ActivityState, entry: EntryOf<TKind>) => ActivityState };

const APPLY: ApplyEntry = {
    seen: applySeen,
    online: applyConnection,
    offline: applyConnection,
    approved: applyDecided,
    rejected: applyDecided,
    skipped: applyDecided,
    bid_placed: applyBidPlaced,
    bid_refused: applyBidRefused,
    leading: applyHighestBid,
    outbid: applyHighestBid,
    won: applyAuctionEnd,
    lost: applyAuctionEnd,
    left: applyAuctionEnd,
    not_joined: applyAuctionEnd,
    bought: applyTrade,
    awaiting_offer: applyTrade,
    offer_accepted: applyTrade,
    received: applyTrade,
    delivery_failed: applyTrade,
    purchase_disputed: applyTrade,
    purchase_cancelled: applyTrade,
    listed: applyTrade,
    buyer_found: applyTrade,
    sale_offer_sent: applyTrade,
    sale_accepted: applyTrade,
    sale_offer_cancelled: applyTrade,
    held: applyTrade,
    credited: applyTrade,
    listing_cancelled: applyTrade,
    sale_disputed: applyTrade,
    sale_reversed: applyTrade,
};

export const applyEntry = (state: ActivityState, entry: ActivityEntry): ActivityState => {
    const apply = APPLY[entry.kind] as (state: ActivityState, entry: ActivityEntry) => ActivityState;
    return apply(state, entry);
};
