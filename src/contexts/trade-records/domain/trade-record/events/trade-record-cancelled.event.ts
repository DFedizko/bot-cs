import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordCancelledPayload = FactPayload;

export class TradeRecordCancelledEvent extends TradeRecordEvent<TradeRecordCancelledPayload> {
    static readonly EVENT_NAME = "trade_record.cancelled";

    constructor(id: TradeRecordId, payload: TradeRecordCancelledPayload, occurredAt: number) {
        super(TradeRecordCancelledEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
