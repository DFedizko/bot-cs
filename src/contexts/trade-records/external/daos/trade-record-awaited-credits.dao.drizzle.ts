import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { AwaitedCredit, AwaitedCreditsDao } from "../../application/alert-late-credits/awaited-credits.dao";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradeRecordAwaitedCreditsDaoDrizzle implements AwaitedCreditsDao {
    private static readonly SOLD_NOT_CREDITED = [TradeRecordStatus.SOLD, TradeRecordStatus.REVERSIBLE];

    constructor(private readonly database: DrizzleDatabase) {}

    async findAwaited(accountId: number): Promise<AwaitedCredit[]> {
        const awaited = this.database
            .select({
                tradeRecordId: records.tradeRecordId,
                marketHashName: records.marketHashName,
                depositId: records.depositId,
                soldAt: records.soldAt,
                reversalWindowEndsAt: records.reversalWindowEndsAt,
            })
            .from(records)
            .where(
                and(
                    eq(records.accountId, accountId),
                    inArray(records.status, TradeRecordAwaitedCreditsDaoDrizzle.SOLD_NOT_CREDITED),
                    isNotNull(records.depositId),
                    isNotNull(records.soldAt),
                ),
            )
            .orderBy(asc(records.soldAt))
            .all();
        return awaited.flatMap(({ depositId, soldAt, ...credit }) =>
            depositId === null || soldAt === null ? [] : [{ ...credit, depositId, soldAt }],
        );
    }
}
