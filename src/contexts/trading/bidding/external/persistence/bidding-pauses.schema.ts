import { integer, sqliteTable } from "drizzle-orm/sqlite-core";

export const biddingPauses = sqliteTable("bidding_pauses", {
    accountId: integer("account_id").primaryKey(),
    pausedAt: integer("paused_at").notNull(),
});
