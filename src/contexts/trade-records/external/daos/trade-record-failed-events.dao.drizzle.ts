import { asc, isNull } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type {
    NewFailedEvent,
    TradeRecordFailedEventsDao,
} from "../../infrastructure/daos/trade-record-failed-events.dao";
import type { TradeRecordFailedEventRow } from "../../infrastructure/daos/trade-record-failed-event.row";
import { tradeRecordFailedEvents as failures } from "../persistence/trade-record-failed-events.schema";

export class TradeRecordFailedEventsDaoDrizzle implements TradeRecordFailedEventsDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async record(failure: NewFailedEvent): Promise<void> {
        this.database.insert(failures).values(failure).run();
    }

    async listUnresolved(): Promise<TradeRecordFailedEventRow[]> {
        return this.database.select().from(failures).where(isNull(failures.resolvedAt)).orderBy(asc(failures.id)).all();
    }
}
