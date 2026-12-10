import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordReversedPayload = FactPayload;

export class TradeRecordReversedEvent extends TradeRecordEvent<TradeRecordReversedPayload> {
    static readonly EVENT_NAME = "trade_record.reversed";

    constructor(id: TradeRecordId, payload: TradeRecordReversedPayload, occurredAt: number) {
        super(TradeRecordReversedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
