import { and, eq, isNull, sql } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { FailedPurchasesDao } from "../../application/reconcile-trades/failed-purchases.dao";
import { RecordPurchaseCommand } from "../../application/record-purchase/record-purchase.command";
import { tradeRecordFailedEvents as failed } from "../persistence/trade-record-failed-events.schema";

export class TradeRecordFailedPurchasesDaoDrizzle implements FailedPurchasesDao {
    private static readonly NONE = 0;
    private static readonly COMMAND_NAME = sql`json_extract(${failed.payload}, '$.name')`;
    private static readonly PURCHASE_ID = sql`json_extract(${failed.payload}, '$.purchaseId')`;

    constructor(private readonly database: DrizzleDatabase) {}

    async holds(purchaseId: number): Promise<boolean> {
        const count = await this.database.$count(
            failed,
            and(
                isNull(failed.resolvedAt),
                eq(TradeRecordFailedPurchasesDaoDrizzle.COMMAND_NAME, RecordPurchaseCommand.COMMAND_NAME),
                eq(TradeRecordFailedPurchasesDaoDrizzle.PURCHASE_ID, purchaseId),
            ),
        );
        return count > TradeRecordFailedPurchasesDaoDrizzle.NONE;
    }
}
