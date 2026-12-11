import { integer, sqliteTable } from "drizzle-orm/sqlite-core";

export const tradeRecordSyncCursors = sqliteTable("trade_record_sync_cursors", {
    accountId: integer("account_id").primaryKey(),
    lastSyncedAt: integer("last_synced_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
});
