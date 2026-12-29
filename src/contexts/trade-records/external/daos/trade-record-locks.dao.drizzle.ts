import { and, asc, eq, isNotNull, isNull, lte, type SQL } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { DatedTradeLock, TradeLocksDao } from "../../application/trade-locks.dao";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradeRecordLocksDaoDrizzle implements TradeLocksDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findWithoutEnd(accountId: number): Promise<number[]> {
        return this.findLocked(accountId, isNull(records.tradeLockEndsAt)).flatMap(({ purchaseId }) =>
            purchaseId === null ? [] : [purchaseId],
        );
    }

    async findEndingUntil(accountId: number, until: number): Promise<DatedTradeLock[]> {
        return this.findLocked(accountId, lte(records.tradeLockEndsAt, until)).flatMap(({ purchaseId, endsAt }) =>
            purchaseId === null || endsAt === null ? [] : [{ purchaseId, endsAt }],
        );
    }

    private findLocked(accountId: number, whose: SQL) {
        return this.database
            .select({ purchaseId: records.purchaseId, endsAt: records.tradeLockEndsAt })
            .from(records)
            .where(
                and(
                    eq(records.accountId, accountId),
                    eq(records.status, TradeRecordStatus.TRADE_LOCKED),
                    isNotNull(records.purchaseId),
                    whose,
                ),
            )
            .orderBy(asc(records.tradeLockEndsAt))
            .all();
    }
}
