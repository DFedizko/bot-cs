import type { GetTrade, Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import {
    MP7_ASSET_ID,
    MP7_EXPECTED_PRICE,
    MP7_ITEM_ID_WHEN_BOUGHT,
    MP7_NAME,
    MP7_PURCHASE_CENTS,
} from "./transactions.mock";

export const MP7_PURCHASE_ID = 27640766;
export const MP7_WEAR = 0.37;
export const MP7_RECOMMENDED_CENTS = 47;
export const MP7_RECEIVED_AT = Date.parse("2025-04-30T01:08:46Z");
export const MP7_DEPOSIT_ID = 370209840;
export const MP7_SELLER_CLICKED_SEND_AT = 1796222624000;
export const MP7_REVERSIBLE_AT = 1796222784000;
export const MP7_REVERSAL_WINDOW_ENDS_AT = 1796829000000;
export const MP7_LISTED_AT = Date.parse("2026-12-02T14:39:59Z");
const SECONDS = 1000;

export const mp7Withdrawal = (overrides: Partial<Trade> = {}): Trade => ({
    id: MP7_PURCHASE_ID,
    total_value: MP7_PURCHASE_CENTS,
    item_id: MP7_ITEM_ID_WHEN_BOUGHT,
    item: {
        asset_id: 33706943796,
        id: MP7_ITEM_ID_WHEN_BOUGHT,
        is_commodity: false,
        market_name: MP7_NAME,
        market_value: 0.44,
        suggested_price: 0.47,
        wear: MP7_WEAR,
        type: "StatTrak™ Mil-Spec Grade SMG",
    },
    status: 6,
    status_message: "Completed",
    tradeoffer_id: MP7_ITEM_ID_WHEN_BOUGHT,
    metadata: {
        expires_at: 1745976913,
        auction_highest_bid: MP7_PURCHASE_CENTS,
        auction_ends_at: 1745975033,
        auction_highest_bidder: 4805684,
        auction_number_of_bids: 1,
    },
    created_at: "2025-04-30 01:03:57",
    updated_at: "2025-04-30 01:08:46",
    ...overrides,
});

export const mp7Deposit = (overrides: Partial<Trade> = {}): Trade => ({
    id: MP7_DEPOSIT_ID,
    total_value: MP7_EXPECTED_PRICE,
    item_id: 4373098250,
    item: {
        asset_id: MP7_ASSET_ID,
        id: 4373098250,
        is_commodity: false,
        market_name: MP7_NAME,
        market_value: 3.26,
        suggested_price: 0.69,
        wear: MP7_WEAR,
        type: "StatTrak™ Mil-Spec Grade SMG",
    },
    status: 6,
    status_message: "Completed by trading automation",
    tradeoffer_id: 31315184,
    metadata: {
        verified_as_accepted_by_automation: true,
        expires_at: 1796265875,
        seller_clicked_send_at: MP7_SELLER_CLICKED_SEND_AT / SECONDS,
        completed_but_reversible_at: MP7_REVERSIBLE_AT / SECONDS,
        trade_protection_end_at: MP7_REVERSAL_WINDOW_ENDS_AT / SECONDS,
        item_inspected: true,
        auction_number_of_bids: 0,
    },
    created_at: "2026-12-02 14:39:59",
    updated_at: "2026-12-09 15:06:40",
    ...overrides,
});

export const tradeFound = (data: Trade): GetTrade.Response => ({ success: true, data });

export const tradeNotFound = (): GetTrade.NotFoundResponse => ({ success: true });
