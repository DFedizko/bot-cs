import type { ActivityEntry } from "../activity/activity-entry";
import type { AuctionAction } from "../auction-action";

const ACTION_OF_KIND: Partial<Record<ActivityEntry["kind"], AuctionAction>> = {
    approved: "match_found",
    outbid: "outbid",
    bid_refused: "bid_refused",
    won: "won",
    lost: "lost",
    left: "left_at_maximum",
    bought: "bought_directly",
    awaiting_offer: "waiting_for_offer",
    received: "received",
    delivery_failed: "delivery_failed",
    purchase_disputed: "delivery_failed",
    purchase_cancelled: "delivery_failed",
    listed: "listed",
    buyer_found: "buyer_found",
    sale_offer_sent: "offer_sent",
    sale_accepted: "money_held",
    held: "money_held",
    credited: "credited",
    sale_offer_cancelled: "reversed",
    listing_cancelled: "reversed",
    sale_disputed: "reversed",
    sale_reversed: "reversed",
};

export function toAction(entry: ActivityEntry): AuctionAction | null {
    if (entry.kind === "bid_placed") return entry.isCounterBid ? "counter_bid" : "bid_placed";
    return ACTION_OF_KIND[entry.kind] ?? null;
}
