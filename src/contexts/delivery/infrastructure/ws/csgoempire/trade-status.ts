import type { TradeWithdrawal } from "../../http/csgoempire/types/trade-withdrawal";
import type { TradeStatus } from "../../http/csgoempire/types/trade-status";

export interface TradeStatusUpdate {
    type: "withdrawal" | (string & {});
    data: TradeWithdrawal;
}

export interface DepositStatusUpdate {
    type: "deposit";
    data: { id: number; status?: TradeStatus; metadata?: { expires_at?: number } };
}

export type TradeStatusEvent = TradeStatusUpdate[];

export type SaleTradeStatusEvent = (TradeStatusUpdate | DepositStatusUpdate)[];
