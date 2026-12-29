import type { EventUpcaster, StoredPayload } from "@/packages/infrastructure/event-sourcing/event-upcaster";
import { TradeRecordOpenedEvent } from "../../../domain/trade-record/events/trade-record-opened.event";

export class OpenedReferencePriceUpcaster implements EventUpcaster {
    readonly eventType = TradeRecordOpenedEvent.EVENT_NAME;
    readonly fromVersion = 1;

    upcast({ recommendedCents, ...payload }: StoredPayload): StoredPayload {
        return { ...payload, purchaseReferenceCents: recommendedCents };
    }
}
