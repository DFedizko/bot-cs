import { and, asc, eq, gte, lte, notInArray, sql } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { ENDED_STATUSES, TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type {
    CreditedTradeReading,
    CreditPeriod,
    OpenTradesReading,
    TradesPerformanceDao,
} from "../../application/trades-performance.dao";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradesPerformanceDaoDrizzle implements TradesPerformanceDao {
    private static readonly OPEN_TRADES = {
        costCents: sql<number>`coalesce(sum(${records.purchaseCents}), 0)`,
        withoutCost: sql<number>`count(*) - count(${records.purchaseCents})`,
    };

    constructor(private readonly database: DrizzleDatabase) {}

    async listCredited(accountId: number, { from, to }: CreditPeriod): Promise<CreditedTradeReading[]> {
        return this.database
            .select({
                costCents: records.purchaseCents,
                profitCents: records.profitCents,
                cycleTimeMs: records.cycleTimeMs,
                creditedAt: records.creditedAt,
            })
            .from(records)
            .where(
                and(
                    eq(records.accountId, accountId),
                    eq(records.status, TradeRecordStatus.CREDITED),
                    gte(records.creditedAt, from),
                    lte(records.creditedAt, to),
                ),
            )
            .orderBy(asc(records.creditedAt))
            .all() as CreditedTradeReading[];
    }

    async sumOpenTrades(accountId: number): Promise<OpenTradesReading> {
        const [open] = this.database
            .select(TradesPerformanceDaoDrizzle.OPEN_TRADES)
            .from(records)
            .where(and(eq(records.accountId, accountId), notInArray(records.status, [...ENDED_STATUSES])))
            .all();
        return { costCents: Number(open?.costCents), withoutCost: Number(open?.withoutCost) };
    }
}
