import type { AuctionUpdate } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/auction-update";

export const auctionUpdate: AuctionUpdate = [
    {
        id: 900000014,
        above_recommended_price: -2.02,
        auction_highest_bid: 932,
        auction_highest_bidder: 90000011,
        auction_number_of_bids: 4,
        auction_ends_at: 1792853449,
    },
    {
        id: 900000015,
        above_recommended_price: 0.94,
        auction_highest_bid: 76,
        auction_highest_bidder: 90000012,
        auction_number_of_bids: 5,
        auction_ends_at: 1792853347,
    },
    {
        id: 900000015,
        above_recommended_price: 2.33,
        auction_highest_bid: 77,
        auction_highest_bidder: 90000013,
        auction_number_of_bids: 6,
        auction_ends_at: 1792853347,
    },
];
