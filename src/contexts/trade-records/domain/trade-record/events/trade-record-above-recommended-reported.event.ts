import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordAboveRecommendedReportedPayload = FactPayload & { aboveRecommendedBps: number };

export class TradeRecordAboveRecommendedReportedEvent extends TradeRecordEvent<TradeRecordAboveRecommendedReportedPayload> {
    static readonly EVENT_NAME = "trade_record.above_recommended_reported";

    constructor(id: TradeRecordId, payload: TradeRecordAboveRecommendedReportedPayload, occurredAt: number) {
        super(TradeRecordAboveRecommendedReportedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
