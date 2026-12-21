import { averageMockOf } from "./average-mock-of";
import { creditedMockTrades } from "./credited-mock-trades";
import type { MockDashboardPeriod, MockTradesSummary } from "./mock-dashboard";
import type { MockTradeRecord } from "./mock-trade-record";

const OPEN_STATUSES = new Set(["bought", "receiving", "trade_locked", "tradable", "listed", "sold", "reversible"]);
const NONE = 0;

export function summarizeMockTrades(
    records: ReadonlyArray<MockTradeRecord>,
    period: MockDashboardPeriod,
): MockTradesSummary {
    const credited = creditedMockTrades(records, period);
    const open = records.filter(
        (record) => OPEN_STATUSES.has(record.status) && String(record.accountId) === period.accountId,
    );
    return {
        creditedTrades: credited.length,
        tradesWithoutCost: credited.filter(({ purchaseCents }) => purchaseCents === null).length,
        totalProfitCents: credited.reduce((sum, { profitCents }) => sum + (profitCents ?? NONE), NONE),
        averageReturnBps: averageMockOf(credited.map(({ returnBps }) => returnBps)),
        averageCycleTimeMs: averageMockOf(credited.map(({ cycleTimeMs }) => cycleTimeMs)),
        averageDailyReturnPpm: averageMockOf(credited.map(({ dailyReturnPpm }) => dailyReturnPpm ?? null)),
        openTradesCostCents: open.reduce((sum, { purchaseCents }) => sum + (purchaseCents ?? NONE), NONE),
        openTradesWithoutCost: open.filter(({ purchaseCents }) => purchaseCents === null).length,
    };
}
