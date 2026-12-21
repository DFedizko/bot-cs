import { integer, primaryKey, sqliteTable } from "drizzle-orm/sqlite-core";

export const tradeRecordPurchaseAttempts = sqliteTable(
    "trade_record_purchase_attempts",
    {
        accountId: integer("account_id").notNull(),
        depositId: integer("deposit_id").notNull(),
        attemptedAt: integer("attempted_at").notNull(),
    },
    (table) => [primaryKey({ columns: [table.accountId, table.depositId] })],
);
