import type {
    DecimalCoins,
    DepositStatusUpdate,
    SaleTradeStatusEvent,
    TradeStatusEvent,
    TradeStatusWithdrawal,
} from "@/contexts/delivery/infrastructure/ws/csgoempire/trade-status";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import type { TradeWithdrawal } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import { tradeWithdrawal } from "../../../external/http/csgoempire/__mocks__/trade-withdrawal.mock";

type StatusChange = Pick<TradeWithdrawal, "status" | "status_message">;

export const TERMINAL_STATUSES: StatusChange[] = [
    { status: 6, status_message: "Completed" },
    { status: 7, status_message: "Declined" },
    { status: 8, status_message: "Canceled" },
    { status: 9, status_message: "Timed Out" },
    { status: 11, status_message: "Disputed" },
    { status: -1, status_message: "Error" },
    { status: 13, status_message: "CompletedButReversible" },
    { status: 14, status_message: "TradeReversed" },
    { status: 15, status_message: "TimedOutButReversible" },
];

export const SENDING = { status: 3, status_message: "Sending" } as const;

export const SUGGESTED_COINS = 6.52 as DecimalCoins;
export const SUGGESTED_CENTS = 652;
const MARKET_COINS = 7 as DecimalCoins;

export const statusWithdrawal = (overrides: Partial<TradeStatusWithdrawal> = {}): TradeStatusWithdrawal => {
    const withdrawal = tradeWithdrawal();
    return {
        ...withdrawal,
        item: { ...withdrawal.item, market_value: MARKET_COINS, suggested_price: SUGGESTED_COINS },
        ...overrides,
    };
};

export const tradeStatus = (overrides: Partial<TradeStatusWithdrawal> = {}): TradeStatusEvent => [
    { type: "withdrawal", data: statusWithdrawal(overrides) },
];

export const depositStatus = (): TradeStatusEvent => [{ type: "deposit", data: statusWithdrawal() }];

export const capturedDepositStatus = (depositId: number, status: TradeStatus): SaleTradeStatusEvent => [
    {
        type: "deposit",
        data: {
            id: depositId,
            status,
            item_id: 4373098250,
            item: {
                market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
                market_value: 3.26,
                asset_id: 43610773102,
            },
            total_value: 326,
            suggested_price: 69,
        } as DepositStatusUpdate["data"],
    },
];
