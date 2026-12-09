import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordDisputedPayload = FactPayload;

export class TradeRecordDisputedEvent extends TradeRecordEvent<TradeRecordDisputedPayload> {
    static readonly EVENT_NAME = "trade_record.disputed";

    constructor(id: TradeRecordId, payload: TradeRecordDisputedPayload, occurredAt: number) {
        super(TradeRecordDisputedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
