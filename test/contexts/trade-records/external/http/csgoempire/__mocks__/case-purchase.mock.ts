import type { Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import type { WithdrawalInvoiceTransaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { mp7Withdrawal } from "./trades.mock";
import { purchaseTransaction } from "./transactions.mock";

export const CASE_NAME = "Dreams & Nightmares Case";
export const CASE_PURCHASE_ID = 90000006;
export const CASE_PURCHASE_CENTS = 88;
export const CASE_DEPOSIT_ID = 900000010;
const CASE_ASSET_ID = 90000000103;

export const caseTransaction = (): WithdrawalInvoiceTransaction =>
    purchaseTransaction({ itemId: CASE_DEPOSIT_ID, cents: CASE_PURCHASE_CENTS, name: CASE_NAME });

export const caseWithdrawal = (float: { wear?: null }): Trade =>
    mp7Withdrawal({
        id: CASE_PURCHASE_ID,
        total_value: CASE_PURCHASE_CENTS,
        item_id: CASE_DEPOSIT_ID,
        tradeoffer_id: CASE_DEPOSIT_ID,
        item: {
            asset_id: CASE_ASSET_ID,
            id: CASE_DEPOSIT_ID,
            is_commodity: false,
            market_name: CASE_NAME,
            market_value: 0.88,
            suggested_price: 0.93,
            type: "Base Grade Container",
            ...float,
        },
    });
