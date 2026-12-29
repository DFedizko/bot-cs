import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type DeliveryStep = "offer_accepted" | "disputed" | "failed";

export type DeliveryProgressedPayload = { accountId: number; purchaseId: number; step: DeliveryStep; at: number };

export class DeliveryProgressedEvent extends IntegrationEvent<DeliveryProgressedPayload> {
    static readonly EVENT_NAME = "delivery_progressed";

    constructor(payload: DeliveryProgressedPayload) {
        super({ name: DeliveryProgressedEvent.EVENT_NAME, payload });
    }
}
