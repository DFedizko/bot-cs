import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordCostSetPayload = FactPayload & { purchaseCents: number };

export class TradeRecordCostSetEvent extends TradeRecordEvent<TradeRecordCostSetPayload> {
    static readonly EVENT_NAME = "trade_record.cost_set";

    constructor(id: TradeRecordId, payload: TradeRecordCostSetPayload, occurredAt: number) {
        super(TradeRecordCostSetEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
