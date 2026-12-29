import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordSoldPayload = FactPayload & { saleCents: number; saleReferenceCents: number | null };

export class TradeRecordSoldEvent extends TradeRecordEvent<TradeRecordSoldPayload> {
    static readonly EVENT_NAME = "trade_record.sold";

    constructor(id: TradeRecordId, payload: TradeRecordSoldPayload, occurredAt: number) {
        super(TradeRecordSoldEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
