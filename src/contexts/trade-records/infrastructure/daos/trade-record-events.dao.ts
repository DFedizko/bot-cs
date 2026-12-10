import type { TradeRecordEventRow } from "./trade-record-event.row";
import type { TradeRecordRow } from "./trade-record.row";

export type TradeRecordCommit = {
    streamId: string;
    expectedVersion: number;
    events: TradeRecordEventRow[];
    projection: TradeRecordRow;
};

export interface TradeRecordEventsDao
    extends TradeRecordEventsDao.Append, TradeRecordEventsDao.ReadStream, TradeRecordEventsDao.ReadAll {}

export namespace TradeRecordEventsDao {
    export interface Append {
        append(commit: TradeRecordCommit): Promise<void>;
    }

    export interface ReadStream {
        readStream(streamId: string): Promise<TradeRecordEventRow[]>;
    }

    export interface ReadAll {
        readAll(): Promise<TradeRecordEventRow[]>;
    }
}
