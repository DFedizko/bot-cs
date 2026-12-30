import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type Receipt = { tradeLockEndsAt: number | null; steamOfferId: string | null };

export type TradeRecordReceivedPayload = FactPayload & Receipt;

export class TradeRecordReceivedEvent extends TradeRecordEvent<TradeRecordReceivedPayload> {
    static readonly EVENT_NAME = "trade_record.received";

    constructor(id: TradeRecordId, payload: TradeRecordReceivedPayload, occurredAt: number) {
        super(TradeRecordReceivedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
