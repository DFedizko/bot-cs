import type { AuctionAction } from "../auction-action";

export const MOTION_DURATIONS: Readonly<Record<AuctionAction, number>> = {
    match_found: 500,
    bid_placed: 500,
    outbid: 600,
    counter_bid: 400,
    bid_refused: 500,
    won: 1_600,
    lost: 700,
    left_at_maximum: 800,
    bought_directly: 500,
    waiting_for_offer: 700,
    received: 700,
    delivery_failed: 700,
    listed: 600,
    buyer_found: 500,
    offer_sent: 800,
    money_held: 700,
    credited: 900,
    reversed: 800,
};
