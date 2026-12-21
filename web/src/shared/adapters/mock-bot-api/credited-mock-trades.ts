import type { MockDashboardPeriod } from "./mock-dashboard";
import type { MockTradeRecord } from "./mock-trade-record";

const CREDITED = "credited";

export const creditedMockTrades = (
    records: ReadonlyArray<MockTradeRecord>,
    { accountId, from, to }: MockDashboardPeriod,
) =>
    records.filter((record) => {
        const creditedAt = record.creditedAt === null ? Number.NaN : Date.parse(record.creditedAt);
        return (
            record.status === CREDITED &&
            String(record.accountId) === accountId &&
            creditedAt >= from &&
            creditedAt <= to
        );
    });
