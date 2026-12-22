import { eq } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { SyncCursor, SyncCursorsDao } from "../../application/reconcile-trades/sync-cursors.dao";
import { tradeRecordSyncCursors as cursors } from "../persistence/trade-record-sync-cursors.schema";

export class TradeRecordSyncCursorsDaoDrizzle implements SyncCursorsDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async find(accountId: number): Promise<SyncCursor | undefined> {
        const cursor = this.database.select().from(cursors).where(eq(cursors.accountId, accountId)).get();
        return cursor && { accountId, lastSyncedAt: cursor.lastSyncedAt, readAt: cursor.updatedAt };
    }

    async save({ accountId, lastSyncedAt, readAt }: SyncCursor): Promise<void> {
        this.database
            .insert(cursors)
            .values({ accountId, lastSyncedAt, updatedAt: readAt })
            .onConflictDoUpdate({ target: cursors.accountId, set: { lastSyncedAt, updatedAt: readAt } })
            .run();
    }
}
