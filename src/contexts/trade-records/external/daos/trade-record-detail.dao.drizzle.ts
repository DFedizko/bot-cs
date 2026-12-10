import { asc, eq } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type {
    TradeRecordDetail,
    TradeRecordDetailDao,
} from "../../application/get-trade-record/trade-record-detail.dao";
import type { TradeRecordStep } from "../../application/get-trade-record/get-trade-record.response";
import type { TradeRecordRow } from "../../infrastructure/daos/trade-record.row";
import { TradeRecordReadingMapper } from "../../infrastructure/persistence/trade-record-reading.mapper";
import { tradeRecordEvents as events } from "../persistence/trade-record-events.schema";
import { tradeRecords as records } from "../persistence/trade-records.schema";

type StoredEvent = typeof events.$inferSelect;

export class TradeRecordDetailDaoDrizzle implements TradeRecordDetailDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findById(tradeRecordId: string): Promise<TradeRecordDetail | undefined> {
        const row = this.database.select().from(records).where(eq(records.tradeRecordId, tradeRecordId)).get();
        if (!row) return undefined;
        return {
            record: TradeRecordReadingMapper.toReading(row as TradeRecordRow),
            timeline: this.timelineOf(tradeRecordId),
        };
    }

    private timelineOf(tradeRecordId: string): TradeRecordStep[] {
        return this.database
            .select()
            .from(events)
            .where(eq(events.streamId, tradeRecordId))
            .orderBy(asc(events.streamVersion))
            .all()
            .map((event) => this.toStep(event));
    }

    private toStep(event: StoredEvent): TradeRecordStep {
        const { factKey, ...details } = JSON.parse(event.payload) as Record<string, unknown>;
        return {
            version: event.streamVersion,
            event: event.eventType,
            at: new Date(event.occurredAt).toISOString(),
            recordedAt: new Date(event.recordedAt).toISOString(),
            factKey: String(factKey),
            details,
        };
    }
}
