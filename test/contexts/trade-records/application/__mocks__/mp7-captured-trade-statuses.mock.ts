import type { ActiveDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import { activeDeposit } from "../../../trading/deposit/external/http/csgoempire/__mocks__/active-trades.mock";

const MP7_DEPOSIT_ID = 370209840;
const MP7_ITEM_ID = 4373098250;
const MP7_ASSET_ID = 43610773102;
const MP7_VALUE = 326;
const MP7_NAME = "StatTrak™ MP7 | Armor Core (Field-Tested)";
const MP7_SENDING_CAPTURE_UPDATED_AT = "2026-12-02 14:41:01";
export const MP7_SENDING_AT = Date.parse("2026-12-02T14:41:01.000Z");

export const mp7ActiveDeposit = (): ActiveDeposit => {
    const deposit = activeDeposit();
    return {
        ...deposit,
        id: MP7_DEPOSIT_ID,
        item_id: MP7_ITEM_ID,
        total_value: MP7_VALUE,
        updated_at: MP7_SENDING_CAPTURE_UPDATED_AT,
        item: {
            ...deposit.item,
            id: MP7_ITEM_ID,
            asset_id: MP7_ASSET_ID,
            market_name: MP7_NAME,
            market_value: MP7_VALUE,
        },
    };
};

export const mp7CapturedTradeStatuses = (): unknown[] => [
    [
        {
            type: "deposit",
            data: {
                id: 370209840,
                total_value: 326,
                item_id: 4373098250,
                item: {
                    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                    market_value: 3.26,
                    asset_id: 43610773102,
                },
                status: 2,
                created_at: "2026-12-02 14:39:59",
                updated_at: "2026-12-02 14:39:59",
                metadata: { auction_number_of_bids: 0, item_inspected: true },
                suggested_price: 69,
            },
        },
    ],
    [
        {
            type: "deposit",
            data: {
                status: 4,
                status_message: "Confirming",
                tradeoffer_id: 31315184,
                created_at: "2026-12-02 14:39:59",
                updated_at: "2026-12-02 14:40:58",
                id: 370209840,
                item_id: 4373098250,
                item: {
                    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                    market_value: 3.26,
                    asset_id: 43610773102,
                },
                total_value: 326,
                suggested_price: 69,
            },
        },
    ],
    [
        {
            type: "deposit",
            data: {
                status: 3,
                status_message: "Sending",
                metadata: {
                    item_validation: { numWrongItemDetections: 0, validItemDetected: false },
                    expires_at: 1796265659,
                },
                created_at: "2026-12-02 14:39:59",
                updated_at: "2026-12-02 14:41:01",
                id: 370209840,
                item_id: 4373098250,
                tradeoffer_id: 31315184,
                item: {
                    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                    market_value: 3.26,
                    asset_id: 43610773102,
                },
                total_value: 326,
                suggested_price: 69,
            },
        },
    ],
    [
        {
            type: "deposit",
            data: {
                metadata: { seller_clicked_send_at: 1796222624 },
                created_at: "2026-12-02 14:39:59",
                updated_at: "2026-12-02 14:43:44",
                id: 370209840,
                item_id: 4373098250,
                tradeoffer_id: 31315184,
                item: {
                    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                    market_value: 3.26,
                    asset_id: 43610773102,
                },
                total_value: 326,
                suggested_price: 69,
            },
        },
    ],
    [
        {
            type: "deposit",
            data: {
                status: 5,
                status_message: "Sent",
                metadata: {
                    item_validation: { validItemDetected: true, validatedAt: 1796222675 },
                    expires_at: 1796265875,
                },
                created_at: "2026-12-02 14:39:59",
                updated_at: "2026-12-02 14:44:35",
                id: 370209840,
                item_id: 4373098250,
                tradeoffer_id: 31315184,
                item: {
                    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                    market_value: 3.26,
                    wear: 0.37,
                    asset_id: 43610773102,
                },
                total_value: 326,
                suggested_price: 69,
            },
        },
    ],
    [
        {
            type: "deposit",
            data: {
                status: 13,
                status_message: "Completed But Reversible",
                metadata: {
                    verified_as_accepted_by_automation: true,
                    completed_but_reversible_at: 1796222784,
                    trade_protection_end_at: 1796829000,
                    partial_payment: {
                        amount_coins: 1,
                        paid_at: null,
                        blocked_at: "2026-12-02 14:46:24",
                        unblocked_at: null,
                        unblocked_amount_coins: null,
                        refunded_at: null,
                        error: null,
                        payments: [{ type: "daily_rewards", amount_coins: 1 }],
                    },
                },
                created_at: "2026-12-02 14:39:59",
                updated_at: "2026-12-02 14:46:24",
                id: 370209840,
                item_id: 4373098250,
                tradeoffer_id: 31315184,
                item: {
                    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                    market_value: 3.26,
                    asset_id: 43610773102,
                },
                total_value: 326,
                suggested_price: 69,
            },
        },
    ],
];
