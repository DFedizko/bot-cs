import type { CancelDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/cancel-deposit";
import type { CreateDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/create-deposit";
import type { GetDepositStatus } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-deposit-status";
import type { MarkDepositSent } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/mark-deposit-sent";
import type { SellDepositNow } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/sell-deposit-now";
import type { UpdateDepositPrice } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/update-deposit-price";
import { DEPOSITABLE_ITEM_ID } from "./inventory.mock";

export const DEPOSIT_COIN_VALUE = 10001;
export const TRACKING_CODE = "01K3H28BXWM3HM5MDACGEKETN0";
export const TRACKING_EXPIRES_AT = 1758298962;

export const createDepositRequest = {
    items: [{ id: DEPOSITABLE_ITEM_ID, coin_value: DEPOSIT_COIN_VALUE }],
} satisfies CreateDeposit.Request;

export const createDepositSuccess = {
    success: true,
    data: [
        {
            item_id: 4242007012,
            tracking_code: TRACKING_CODE,
            tracking_expires_at: TRACKING_EXPIRES_AT,
            asset_id: 45030133221,
        },
    ],
} satisfies CreateDeposit.Response;

export const createDepositBadRequest = {} satisfies CreateDeposit.ErrorResponse;

export const depositStatusCompleted = {
    success: true,
    data: {
        user_id: 9181092,
        item_id: 4244017062,
        status: "completed",
        error: null,
        created_at: 1758288162,
        updated_at: 1758288166,
        tracking_expires_at: TRACKING_EXPIRES_AT,
        deposit_id: 328094591,
    },
} satisfies GetDepositStatus.Response;

export const updatePriceSuccess = { success: true } satisfies UpdateDepositPrice.Response;

export const updatePriceInvalid = {
    success: false,
    message: "Invalid custom price for AWP | Acheron (Factory New). Allowed range: min -99%, max 100000%",
    message_localized: { key: "deposit.invalid_custom_price" },
    data: { error_key: null },
} satisfies UpdateDepositPrice.ErrorResponse;

export const cancelDepositSuccess = { success: true } satisfies CancelDeposit.Response;
export const cancelDepositBadRequest = {} satisfies CancelDeposit.ErrorResponse;

export const sellNowSuccess = {
    success: true,
    auction_data: {
        id: 28393316,
        app_id: 730,
        auction_highest_bid: 54,
        auction_highest_bidder: 2700170,
        auction_number_of_bids: 2,
        auction_ends_at: 1638273900,
    },
} satisfies SellDepositNow.Response;
export const sellNowBadRequest = {} satisfies SellDepositNow.ErrorResponse;

export const markSentSuccess = { success: true } satisfies MarkDepositSent.Response;
export const markSentBadRequest = {} satisfies MarkDepositSent.ErrorResponse;
