import { integer, sqliteTable, uniqueIndex } from "drizzle-orm/sqlite-core";

export const tradeRecordPurchaseAttempts = sqliteTable(
    "trade_record_purchase_attempts",
    {
        id: integer("id").primaryKey(),
        accountId: integer("account_id").notNull(),
        depositId: integer("deposit_id").notNull(),
        bidCents: integer("bid_cents"),
        attemptedAt: integer("attempted_at").notNull(),
    },
    (table) => [
        uniqueIndex("trade_record_purchase_attempts_bid_unique").on(table.accountId, table.depositId, table.bidCents),
    ],
);
