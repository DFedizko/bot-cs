import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { TradesPerformancePrimitives } from "../../domain/trade-metrics/trades-performance";

export type SummarizeTradesResponse = TradesPerformancePrimitives & {
    openTradesCostCents: number;
    openTradesWithoutCost: number;
    currency?: UserCurrency;
};
