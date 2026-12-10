import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordUnlockedPayload = FactPayload;

export class TradeRecordUnlockedEvent extends TradeRecordEvent<TradeRecordUnlockedPayload> {
    static readonly EVENT_NAME = "trade_record.unlocked";

    constructor(id: TradeRecordId, payload: TradeRecordUnlockedPayload, occurredAt: number) {
        super(TradeRecordUnlockedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
