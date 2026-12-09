import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordListingCancelledPayload = FactPayload & { reason: string };

export class TradeRecordListingCancelledEvent extends TradeRecordEvent<TradeRecordListingCancelledPayload> {
    static readonly EVENT_NAME = "trade_record.listing_cancelled";

    constructor(id: TradeRecordId, payload: TradeRecordListingCancelledPayload, occurredAt: number) {
        super(TradeRecordListingCancelledEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
