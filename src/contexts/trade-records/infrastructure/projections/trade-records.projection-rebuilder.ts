import type { ProjectionRebuilder } from "../../application/rebuild-projection/projection.rebuilder";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { TradeRecordId } from "../../domain/trade-record/trade-record-id";
import type { TradeRecordEventsDao } from "../daos/trade-record-events.dao";
import type { TradeRecordEventRow } from "../daos/trade-record-event.row";
import type { TradeRecordRow } from "../daos/trade-record.row";
import type { TradeRecordsProjectionDao } from "../daos/trade-records-projection.dao";
import type { TradeRecordEventMapper } from "../persistence/trade-record-event.mapper";
import { TradeRecordProjectionMapper } from "../persistence/trade-record-projection.mapper";

export class TradeRecordsProjectionRebuilder implements ProjectionRebuilder {
    constructor(
        private readonly events: TradeRecordEventsDao.ReadAll,
        private readonly projection: TradeRecordsProjectionDao.ReplaceAll,
        private readonly mapper: TradeRecordEventMapper,
    ) {}

    async rebuild(): Promise<void> {
        const streams = Map.groupBy(await this.events.readAll(), (row) => row.streamId);
        const rows = [...streams.entries()].map(([streamId, stream]) => this.projectStream(streamId, stream));
        await this.projection.replaceAll(rows);
    }

    private projectStream(streamId: string, stream: TradeRecordEventRow[]): TradeRecordRow {
        const record = TradeRecord.fromHistory(
            TradeRecordId.restore(streamId),
            stream.map((row) => this.mapper.toEvent(row)),
        );
        return TradeRecordProjectionMapper.toRow(record.toPrimitives(), stream[stream.length - 1].recordedAt);
    }
}
