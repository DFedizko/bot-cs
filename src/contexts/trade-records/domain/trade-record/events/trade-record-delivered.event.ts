import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordDeliveredPayload = FactPayload;

export class TradeRecordDeliveredEvent extends TradeRecordEvent<TradeRecordDeliveredPayload> {
    static readonly EVENT_NAME = "trade_record.delivered";

    constructor(id: TradeRecordId, payload: TradeRecordDeliveredPayload, occurredAt: number) {
        super(TradeRecordDeliveredEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
