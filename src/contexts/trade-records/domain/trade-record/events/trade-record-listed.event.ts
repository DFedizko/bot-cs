import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordListedPayload = FactPayload & { depositId: number; assetId: string; listedCents: number };

export class TradeRecordListedEvent extends TradeRecordEvent<TradeRecordListedPayload> {
    static readonly EVENT_NAME = "trade_record.listed";

    constructor(id: TradeRecordId, payload: TradeRecordListedPayload, occurredAt: number) {
        super(TradeRecordListedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
