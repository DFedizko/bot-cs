import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordItemDescribedPayload = FactPayload & ItemDetails;

export class TradeRecordItemDescribedEvent extends TradeRecordEvent<TradeRecordItemDescribedPayload> {
    static readonly EVENT_NAME = "trade_record.item_described";

    constructor(id: TradeRecordId, payload: TradeRecordItemDescribedPayload, occurredAt: number) {
        super(TradeRecordItemDescribedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
