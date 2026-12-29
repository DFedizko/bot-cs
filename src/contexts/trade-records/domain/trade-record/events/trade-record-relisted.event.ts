import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordRelistedPayload = FactPayload & { listedCents: number; listedReferenceCents: number | null };

export class TradeRecordRelistedEvent extends TradeRecordEvent<TradeRecordRelistedPayload> {
    static readonly EVENT_NAME = "trade_record.relisted";

    constructor(id: TradeRecordId, payload: TradeRecordRelistedPayload, occurredAt: number) {
        super(TradeRecordRelistedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
