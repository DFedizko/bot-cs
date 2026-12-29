import type { TradeRecordOrigin } from "../trade-record-origin";
import type { TradeRecordId } from "../trade-record-id";
import { TradeRecordEvent, type FactPayload } from "./trade-record.event";

export type TradeRecordOpenedPayload = FactPayload & {
    accountId: number;
    marketHashName: string;
    wearFloat: number | null;
    origin: TradeRecordOrigin;
    purchaseId: number | null;
    purchaseCents: number | null;
    purchaseReferenceCents: number | null;
};

export class TradeRecordOpenedEvent extends TradeRecordEvent<TradeRecordOpenedPayload> {
    static readonly EVENT_NAME = "trade_record.opened";

    constructor(id: TradeRecordId, payload: TradeRecordOpenedPayload, occurredAt: number) {
        super(TradeRecordOpenedEvent.EVENT_NAME, id, payload, occurredAt);
    }
}
