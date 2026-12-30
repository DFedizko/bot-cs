import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordItemInspectedPayload = FactPayload & ItemInspection;

export class TradeRecordItemInspectedEvent extends TradeRecordEvent<TradeRecordItemInspectedPayload> {
    static readonly EVENT_NAME = "trade_record.item_inspected";

    constructor(id: TradeRecordId, payload: TradeRecordItemInspectedPayload, occurredAt: number) {
        super(TradeRecordItemInspectedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
