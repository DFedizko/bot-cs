import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordLockEndReportedPayload = FactPayload & { tradeLockEndsAt: number };

export class TradeRecordLockEndReportedEvent extends TradeRecordEvent<TradeRecordLockEndReportedPayload> {
    static readonly EVENT_NAME = "trade_record.trade_lock_end_reported";

    constructor(id: TradeRecordId, payload: TradeRecordLockEndReportedPayload, occurredAt: number) {
        super(TradeRecordLockEndReportedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
