// The docs show "{}" as the 400 body of these endpoints. These bodies are the ones production
// received; ids and amounts are invented. Not known: the format of params.rawExpiresAt in the restriction, left out
// here, and the body of a 429, which the docs show empty on some endpoints and the fake sends on all of them.
import type { PlaceBidAlreadyPlaced } from "@/contexts/trading/bidding/infrastructure/http/csgoempire/place-bid";

const NO_ERROR_KEY = null;
const MS_PER_MINUTE = 60_000;

export type AuctionData = {
    id: number;
    above_recommended_price: number;
    auction_highest_bid: number | null;
    auction_highest_bidder: number | null;
    auction_number_of_bids: number;
    auction_ends_at: number | null;
};

export type LateBidEnding = 1 | 2;

export const undocumentedRefusal = () => ({});

export const documentedRateLimit = () => "";

export const bidAlreadyPlaced = (nextBid: number, ending: LateBidEnding = 2): PlaceBidAlreadyPlaced => ({
    success: false,
    message: `This item has already been bid on for a higher amount (${ending}).`,
    message_localized: { key: "auction.offer_already_placed" },
    data: { error_key: "bid_already_placed", next_bid: nextBid },
});

export const buyingRestricted = (remainingMs: number, auction: AuctionData) => ({
    success: false,
    message: `You are temporarily restricted from withdrawing or placing bids. Expires: ${Math.ceil(remainingMs / MS_PER_MINUTE)} minutes from now.`,
    message_localized: { key: "pages.deposit.steam.errors.bid_cooldown.receiver" },
    data: { error_key: NO_ERROR_KEY, auction_data: auction },
});

export const lockTimeout = () => ({
    success: false,
    message: "We cannot process your request at the moment. Please try a different item or try again in a few seconds.",
    message_localized: { key: "lock_timeout_exception" },
});

export const auctionFinished = () => ({
    success: false,
    message: "This auction already finished.",
    message_localized: {
        key: "app.exceptions.auctionalreadyfinishedtradeexception.this_auction_already_finished",
    },
    data: { error_key: "auction_already_finished" },
});

export const itemUnavailable = () => ({
    success: false,
    message: "The item you requested is no longer available. (1)",
    message_localized: {
        key: "app.exceptions.tradeexception.the_item_you_requested_is_no_longer_available_1",
    },
    data: { error_key: NO_ERROR_KEY },
});
