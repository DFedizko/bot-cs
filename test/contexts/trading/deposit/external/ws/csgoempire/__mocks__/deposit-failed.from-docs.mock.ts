import type { DepositFailedEvent } from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-failed";

export const FAILED_ITEM_ID = 30013;
export const FAILED_ERROR_KEY = "item_already_deposited";

export const depositFailedFromDocs = (): DepositFailedEvent => [
    {
        response: {
            data: {
                success: false,
                message: "This item is already deposited.",
                error_key: FAILED_ERROR_KEY,
                item_id: FAILED_ITEM_ID,
            },
            status: 400,
            statusText: "Bad Request",
        },
    },
];
