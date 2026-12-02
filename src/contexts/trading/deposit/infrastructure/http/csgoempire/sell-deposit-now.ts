export namespace SellDepositNow {
    export interface Request {
        deposit_id: number;
    }
    export interface Response {
        success: true;
        auction_data: SellDepositNowAuctionData;
    }
    export type ErrorResponse = Record<string, never>;
}

interface SellDepositNowAuctionData {
    id: number;
    app_id: number;
    auction_highest_bid: number;
    auction_highest_bidder: number;
    auction_number_of_bids: number;
    auction_ends_at: number;
}
