import { eq } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { SyncCursor, SyncCursorsDao } from "../../application/reconcile-trades/sync-cursors.dao";
import { tradeRecordSyncCursors as cursors } from "../persistence/trade-record-sync-cursors.schema";

export class TradeRecordSyncCursorsDaoDrizzle implements SyncCursorsDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findLastSyncedAt(accountId: number): Promise<number | undefined> {
        const cursor = this.database
            .select({ lastSyncedAt: cursors.lastSyncedAt })
            .from(cursors)
            .where(eq(cursors.accountId, accountId))
            .get();
        return cursor?.lastSyncedAt;
    }

    async save(cursor: SyncCursor): Promise<void> {
        this.database
            .insert(cursors)
            .values(cursor)
            .onConflictDoUpdate({
                target: cursors.accountId,
                set: { lastSyncedAt: cursor.lastSyncedAt, updatedAt: cursor.updatedAt },
            })
            .run();
    }
}
