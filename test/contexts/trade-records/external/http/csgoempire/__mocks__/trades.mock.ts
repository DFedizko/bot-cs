import type { GetActiveTrades } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-active-trades";
import type { GetTrade, Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import {
    MP7_ASSET_ID,
    MP7_EXPECTED_PRICE,
    MP7_ITEM_ID_WHEN_BOUGHT,
    MP7_NAME,
    MP7_PURCHASE_CENTS,
} from "./transactions.mock";

export const MP7_PURCHASE_ID = 90000002;
export const MP7_WEAR = 0.37;
export const MP7_REFERENCE_CENTS = 47;
export const MP7_RECEIVED_AT = Date.parse("2025-03-20T20:46:35Z");
export const MP7_DEPOSIT_ID = 900000001;
export const MP7_SELLER_CLICKED_SEND_AT = 1792750893000;
export const MP7_REVERSIBLE_AT = 1792751053000;
export const MP7_REVERSAL_WINDOW_ENDS_AT = 1793357269000;
export const MP7_LISTED_AT = Date.parse("2026-10-23T10:17:48Z");
const SECONDS = 1000;

export const mp7Withdrawal = (overrides: Partial<Trade> = {}): Trade => ({
    id: MP7_PURCHASE_ID,
    total_value: MP7_PURCHASE_CENTS,
    item_id: MP7_ITEM_ID_WHEN_BOUGHT,
    item: {
        asset_id: 90000000102,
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
        expires_at: 1742505182,
        auction_highest_bid: MP7_PURCHASE_CENTS,
        auction_ends_at: 1742503302,
        auction_highest_bidder: 9000001,
        auction_number_of_bids: 1,
    },
    created_at: "2025-03-20 20:41:46",
    updated_at: "2025-03-20 20:46:35",
    ...overrides,
});

export const mp7Deposit = (overrides: Partial<Trade> = {}): Trade => ({
    id: MP7_DEPOSIT_ID,
    total_value: MP7_EXPECTED_PRICE,
    item_id: 9000000001,
    item: {
        asset_id: MP7_ASSET_ID,
        id: 9000000001,
        is_commodity: false,
        market_name: MP7_NAME,
        market_value: 3.26,
        suggested_price: 0.69,
        wear: MP7_WEAR,
        type: "StatTrak™ Mil-Spec Grade SMG",
    },
    status: 6,
    status_message: "Completed by trading automation",
    tradeoffer_id: 90000001,
    metadata: {
        verified_as_accepted_by_automation: true,
        expires_at: 1792794144,
        seller_clicked_send_at: MP7_SELLER_CLICKED_SEND_AT / SECONDS,
        completed_but_reversible_at: MP7_REVERSIBLE_AT / SECONDS,
        trade_protection_end_at: MP7_REVERSAL_WINDOW_ENDS_AT / SECONDS,
        item_inspected: true,
        auction_number_of_bids: 0,
    },
    created_at: "2026-10-23 10:17:48",
    updated_at: "2026-10-30 10:44:29",
    ...overrides,
});

export const tradeFound = (data: Trade): GetTrade.Response => ({ success: true, data });

export const tradeNotFound = (): GetTrade.NotFoundResponse => ({ success: true });

export const activeTradesFound = (withdrawals: Trade[], deposits: Trade[] = []): GetActiveTrades.Response => ({
    success: true,
    data: { deposits, withdrawals },
});
