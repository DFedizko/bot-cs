import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordAboveReferenceReportedPayload = FactPayload & { aboveRecommendedBps: number };

export class TradeRecordAboveReferenceReportedEvent extends TradeRecordEvent<TradeRecordAboveReferenceReportedPayload> {
    static readonly EVENT_NAME = "trade_record.above_recommended_reported";

    constructor(id: TradeRecordId, payload: TradeRecordAboveReferenceReportedPayload, occurredAt: number) {
        super(TradeRecordAboveReferenceReportedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
