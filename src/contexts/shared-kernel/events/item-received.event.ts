import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type ItemReceivedPayload = {
    accountId: number;
    purchaseId: number;
    tradeLockEndsAt: number | null;
    steamOfferId: string | null;
};

export class ItemReceivedEvent extends IntegrationEvent<ItemReceivedPayload> {
    static readonly EVENT_NAME = "item_received";

    constructor(payload: ItemReceivedPayload) {
        super({ name: ItemReceivedEvent.EVENT_NAME, payload });
    }
}
