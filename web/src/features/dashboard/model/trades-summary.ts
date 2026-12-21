import type { Currency } from "@/shared/model/currency/currency";

export type TradesSummary = {
    creditedTrades: number;
    tradesWithoutCost: number;
    totalProfitCents: number;
    averageReturnBps: number | null;
    averageCycleTimeMs: number | null;
    averageDailyReturnPpm: number | null;
    openTradesCostCents: number;
    openTradesWithoutCost: number;
    currency: Currency;
};
