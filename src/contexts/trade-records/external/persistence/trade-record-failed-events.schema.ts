import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const tradeRecordFailedEvents = sqliteTable("trade_record_failed_events", {
    id: integer("id").primaryKey(),
    eventName: text("event_name").notNull(),
    payload: text("payload").notNull(),
    error: text("error").notNull(),
    attempts: integer("attempts").notNull(),
    firstFailedAt: integer("first_failed_at").notNull(),
    lastFailedAt: integer("last_failed_at").notNull(),
    resolvedAt: integer("resolved_at"),
});
