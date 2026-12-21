import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { BotAttemptKind } from "../../domain/trade-record/bot-attempt";

export const tradeRecordPurchaseAttempts = sqliteTable(
    "trade_record_purchase_attempts",
    {
        id: integer("id").primaryKey(),
        accountId: integer("account_id").notNull(),
        depositId: integer("deposit_id").notNull(),
        kind: text("kind").$type<BotAttemptKind>().notNull(),
        valueCents: integer("value_cents"),
        attemptedAt: integer("attempted_at").notNull(),
    },
    (table) => [
        uniqueIndex("trade_record_purchase_attempts_unique").on(
            table.accountId,
            table.depositId,
            table.kind,
            table.valueCents,
        ),
    ],
);
