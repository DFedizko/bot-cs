import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordNotesWrittenPayload = FactPayload & { notes: string };

export class TradeRecordNotesWrittenEvent extends TradeRecordEvent<TradeRecordNotesWrittenPayload> {
    static readonly EVENT_NAME = "trade_record.notes_written";

    constructor(id: TradeRecordId, payload: TradeRecordNotesWrittenPayload, occurredAt: number) {
        super(TradeRecordNotesWrittenEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
