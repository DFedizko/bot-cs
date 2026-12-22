import { and, asc, eq, inArray, isNotNull, lt } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { OverduePurchasesDao } from "../../application/reconcile-trades/overdue-purchases.dao";
import { ARRIVING_STATUSES } from "../../domain/trade-record/trade-record-status";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradeRecordOverduePurchasesDaoDrizzle implements OverduePurchasesDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findOverdue(accountId: number, boughtBefore: number): Promise<number[]> {
        const overdue = this.database
            .select({ purchaseId: records.purchaseId })
            .from(records)
            .where(
                and(
                    eq(records.accountId, accountId),
                    inArray(records.status, [...ARRIVING_STATUSES]),
                    lt(records.boughtAt, boughtBefore),
                    isNotNull(records.purchaseId),
                ),
            )
            .orderBy(asc(records.boughtAt))
            .all();
        return overdue.flatMap(({ purchaseId }) => (purchaseId === null ? [] : [purchaseId]));
    }
}
