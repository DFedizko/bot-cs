import { and, asc, eq, inArray } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { OpenSale, OpenSalesDao } from "../../application/reconcile-trades/open-sales.dao";
import { UNDELIVERED_SALE_STATUSES } from "../../domain/trade-record/trade-record-status";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradeRecordOpenSalesDaoDrizzle implements OpenSalesDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findOpen(accountId: number): Promise<OpenSale[]> {
        const open = this.database
            .select({ depositId: records.depositId, status: records.status })
            .from(records)
            .where(and(eq(records.accountId, accountId), inArray(records.status, [...UNDELIVERED_SALE_STATUSES])))
            .orderBy(asc(records.listedAt))
            .all();
        return open.flatMap(({ depositId, status }) => (depositId === null ? [] : [{ depositId, status }]));
    }
}
