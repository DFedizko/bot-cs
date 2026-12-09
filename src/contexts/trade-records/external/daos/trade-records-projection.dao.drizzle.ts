import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { TradeRecordRow } from "../../infrastructure/daos/trade-record.row";
import type { TradeRecordKey, TradeRecordsProjectionDao } from "../../infrastructure/daos/trade-records-projection.dao";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradeRecordsProjectionDaoDrizzle implements TradeRecordsProjectionDao {
    private static readonly IN_OUR_INVENTORY = [TradeRecordStatus.TRADE_LOCKED, TradeRecordStatus.TRADABLE];

    constructor(private readonly database: DrizzleDatabase) {}

    async findStreamId(key: TradeRecordKey): Promise<string | undefined> {
        const found = this.database.select({ id: records.tradeRecordId }).from(records).where(this.byKey(key)).get();
        return found?.id;
    }

    async findAwaitingListing(accountId: number, marketHashName: string): Promise<string | undefined> {
        const found = this.database
            .select({ id: records.tradeRecordId })
            .from(records)
            .where(
                and(
                    eq(records.accountId, accountId),
                    eq(records.marketHashName, marketHashName),
                    inArray(records.status, TradeRecordsProjectionDaoDrizzle.IN_OUR_INVENTORY),
                    isNull(records.assetId),
                ),
            )
            .orderBy(asc(records.boughtAt), asc(records.tradeRecordId))
            .get();
        return found?.id;
    }

    async readAll(): Promise<TradeRecordRow[]> {
        return this.database.select().from(records).orderBy(asc(records.tradeRecordId)).all();
    }

    async replaceAll(rows: TradeRecordRow[]): Promise<void> {
        this.database.transaction((transaction) => {
            transaction.delete(records).run();
            if (rows.length > 0) transaction.insert(records).values(rows).run();
        });
    }

    private byKey(key: TradeRecordKey) {
        if ("purchaseId" in key) return eq(records.purchaseId, key.purchaseId);
        if ("assetId" in key) return eq(records.assetId, key.assetId);
        return eq(records.depositId, key.depositId);
    }
}
