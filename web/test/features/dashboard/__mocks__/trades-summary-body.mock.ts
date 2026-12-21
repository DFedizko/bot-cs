import type { paths } from "@/shared/api/bot-api";

export type TradesSummaryBody =
    paths["/accounts/{accountId}/trade-records/summary"]["get"]["responses"][200]["content"]["application/json"];

export const tradesSummaryBodyMock = (overrides: Partial<TradesSummaryBody> = {}) =>
    ({
        creditedTrades: 42,
        tradesWithoutCost: 2,
        totalProfitCents: 18_250,
        averageReturnBps: 812,
        averageCycleTimeMs: 1_310_400_000,
        averageDailyReturnPpm: 5_214,
        openTradesCostCents: 64_300,
        openTradesWithoutCost: 1,
        ...overrides,
    }) satisfies TradesSummaryBody;
