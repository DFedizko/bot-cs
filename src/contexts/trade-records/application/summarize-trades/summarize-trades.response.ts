import type { TradesPerformancePrimitives } from "../../domain/trade-metrics/trades-performance";

export type SummarizeTradesResponse = TradesPerformancePrimitives & {
    openTradesCostCents: number;
    openTradesWithoutCost: number;
};
