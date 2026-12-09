import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordCreditedPayload = FactPayload & { creditedCents: number };

export class TradeRecordCreditedEvent extends TradeRecordEvent<TradeRecordCreditedPayload> {
    static readonly EVENT_NAME = "trade_record.credited";

    constructor(id: TradeRecordId, payload: TradeRecordCreditedPayload, occurredAt: number) {
        super(TradeRecordCreditedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
