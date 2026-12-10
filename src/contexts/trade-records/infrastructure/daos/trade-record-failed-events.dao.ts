import type { TradeRecordFailedEventRow } from "./trade-record-failed-event.row";

export type NewFailedEvent = Omit<TradeRecordFailedEventRow, "id" | "resolvedAt">;

export interface TradeRecordFailedEventsDao
    extends TradeRecordFailedEventsDao.Record, TradeRecordFailedEventsDao.ListUnresolved {}

export namespace TradeRecordFailedEventsDao {
    export interface Record {
        record(failure: NewFailedEvent): Promise<void>;
    }

    export interface ListUnresolved {
        listUnresolved(): Promise<TradeRecordFailedEventRow[]>;
    }
}
