import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordReversalWindowStartedPayload = FactPayload & { endsAt: number | null };

export class TradeRecordReversalWindowStartedEvent extends TradeRecordEvent<TradeRecordReversalWindowStartedPayload> {
    static readonly EVENT_NAME = "trade_record.reversal_window_started";

    constructor(id: TradeRecordId, payload: TradeRecordReversalWindowStartedPayload, occurredAt: number) {
        super(TradeRecordReversalWindowStartedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
