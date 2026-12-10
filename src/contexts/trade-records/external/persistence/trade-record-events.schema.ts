import { integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

export const tradeRecordEvents = sqliteTable(
    "trade_record_events",
    {
        globalPosition: integer("global_position").primaryKey({ autoIncrement: true }),
        streamId: text("stream_id").notNull(),
        streamVersion: integer("stream_version").notNull(),
        eventType: text("event_type").notNull(),
        schemaVersion: integer("schema_version").notNull(),
        payload: text("payload").notNull(),
        factKey: text("fact_key").notNull().unique(),
        occurredAt: integer("occurred_at").notNull(),
        recordedAt: integer("recorded_at").notNull(),
    },
    (table) => [unique("trade_record_events_stream_version").on(table.streamId, table.streamVersion)],
);
