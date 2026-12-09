import { asc, eq, max } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { TradeRecordCommit, TradeRecordEventsDao } from "../../infrastructure/daos/trade-record-events.dao";
import type { TradeRecordEventRow } from "../../infrastructure/daos/trade-record-event.row";
import { StreamVersionConflictError } from "../../infrastructure/daos/stream-version-conflict.error";
import { tradeRecordEvents as events } from "../persistence/trade-record-events.schema";
import { tradeRecords } from "../persistence/trade-records.schema";

type Transaction = Parameters<Parameters<DrizzleDatabase["transaction"]>[0]>[0];
type StoredEvent = typeof events.$inferSelect;

export class TradeRecordEventsDaoDrizzle implements TradeRecordEventsDao {
    private static readonly EMPTY_STREAM = 0;
    private static readonly VERSION_TAKEN =
        "UNIQUE constraint failed: trade_record_events.stream_id, trade_record_events.stream_version";

    constructor(private readonly database: DrizzleDatabase) {}

    async append(commit: TradeRecordCommit): Promise<void> {
        try {
            this.database.transaction((transaction) => this.commit(transaction, commit));
        } catch (error: unknown) {
            if (this.isVersionTaken(error))
                throw new StreamVersionConflictError(commit.streamId, commit.expectedVersion);
            throw error;
        }
    }

    async readStream(streamId: string): Promise<TradeRecordEventRow[]> {
        const stored = this.database
            .select()
            .from(events)
            .where(eq(events.streamId, streamId))
            .orderBy(asc(events.streamVersion))
            .all();
        return stored.map((row) => this.toRow(row));
    }

    async readAll(): Promise<TradeRecordEventRow[]> {
        const stored = this.database.select().from(events).orderBy(asc(events.globalPosition)).all();
        return stored.map((row) => this.toRow(row));
    }

    private commit(
        transaction: Transaction,
        { streamId, expectedVersion, events: rows, projection }: TradeRecordCommit,
    ) {
        if (this.versionOf(transaction, streamId) !== expectedVersion)
            throw new StreamVersionConflictError(streamId, expectedVersion);
        transaction
            .insert(events)
            .values(rows.map((row) => ({ ...row, payload: JSON.stringify(row.payload) })))
            .run();
        transaction
            .insert(tradeRecords)
            .values(projection)
            .onConflictDoUpdate({ target: tradeRecords.tradeRecordId, set: projection })
            .run();
    }

    private versionOf(transaction: Transaction, streamId: string): number {
        const stream = transaction
            .select({ version: max(events.streamVersion) })
            .from(events)
            .where(eq(events.streamId, streamId))
            .get();
        return stream?.version ?? TradeRecordEventsDaoDrizzle.EMPTY_STREAM;
    }

    private isVersionTaken(error: unknown): boolean {
        if (!(error instanceof Error)) return false;
        if (error.message.includes(TradeRecordEventsDaoDrizzle.VERSION_TAKEN)) return true;
        return this.isVersionTaken(error.cause);
    }

    private toRow(stored: StoredEvent): TradeRecordEventRow {
        return {
            streamId: stored.streamId,
            streamVersion: stored.streamVersion,
            eventType: stored.eventType,
            schemaVersion: stored.schemaVersion,
            payload: JSON.parse(stored.payload) as Record<string, unknown>,
            factKey: stored.factKey,
            occurredAt: stored.occurredAt,
            recordedAt: stored.recordedAt,
        };
    }
}
