import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordReceivingStartedPayload = FactPayload;

export class TradeRecordReceivingStartedEvent extends TradeRecordEvent<TradeRecordReceivingStartedPayload> {
    static readonly EVENT_NAME = "trade_record.receiving_started";

    constructor(id: TradeRecordId, payload: TradeRecordReceivingStartedPayload, occurredAt: number) {
        super(TradeRecordReceivingStartedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
