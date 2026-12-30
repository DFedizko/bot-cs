import type { AuctionAction } from "../../../model/auction-action";
import type { StateTone } from "../../../model/card/card-state";

type MomentWords = { title: string; tone: StateTone; priceLabel: string };

export const MOMENT_WORDS: Readonly<Record<AuctionAction, MomentWords>> = {
    match_found: { title: "Match found", tone: "quiet", priceLabel: "Price" },
    bid_placed: { title: "Bid placed", tone: "us", priceLabel: "Us" },
    outbid: { title: "Outbid", tone: "against", priceLabel: "Another bidder" },
    counter_bid: { title: "Counter bid", tone: "us", priceLabel: "Us" },
    bid_refused: { title: "Bid refused", tone: "stopped", priceLabel: "We tried" },
    won: { title: "Won", tone: "us", priceLabel: "Final price" },
    lost: { title: "Lost", tone: "quiet", priceLabel: "Final price" },
    left_at_maximum: { title: "Left at our maximum", tone: "quiet", priceLabel: "Price" },
    bought_directly: { title: "Bought", tone: "us", priceLabel: "Paid" },
    waiting_for_offer: { title: "Waiting for the offer", tone: "quiet", priceLabel: "Paid" },
    received: { title: "Received", tone: "us", priceLabel: "Paid" },
    delivery_failed: { title: "Not delivered", tone: "stopped", priceLabel: "Paid" },
    listed: { title: "Listed", tone: "quiet", priceLabel: "Asking" },
    buyer_found: { title: "Buyer found", tone: "us", priceLabel: "Price" },
    offer_sent: { title: "Offer sent", tone: "us", priceLabel: "Price" },
    money_held: { title: "Money held", tone: "quiet", priceLabel: "Price" },
    credited: { title: "Sold", tone: "profit", priceLabel: "Price" },
    reversed: { title: "Sale undone", tone: "against", priceLabel: "Price" },
};
