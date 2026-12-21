import type { TradeWithdrawal, TradeWithdrawalItem } from "../../http/csgoempire/types/trade-withdrawal";
import type { TradeStatus } from "../../http/csgoempire/types/trade-status";

export type DecimalCoins = number & { readonly unit: "coins" };

export interface TradeStatusWithdrawalItem extends Omit<TradeWithdrawalItem, "market_value" | "suggested_price"> {
    market_value: DecimalCoins;
    suggested_price: DecimalCoins;
}

export interface TradeStatusWithdrawal extends Omit<TradeWithdrawal, "item"> {
    item: TradeStatusWithdrawalItem;
}

export interface TradeStatusUpdate {
    type: "withdrawal" | (string & {});
    data: TradeStatusWithdrawal;
}

export interface DepositStatusUpdate {
    type: "deposit";
    data: { id: number; status?: TradeStatus };
}

export type TradeStatusEvent = TradeStatusUpdate[];

export type SaleTradeStatusEvent = (TradeStatusUpdate | DepositStatusUpdate)[];
