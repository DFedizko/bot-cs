import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type ItemDepositedPayload = {
    accountId: number;
    depositId: number;
    assetId: string;
    marketHashName: string;
    priceCents: number;
    recommendedCents: number | null;
    reportedAt: number | null;
};

export class ItemDepositedEvent extends IntegrationEvent<ItemDepositedPayload> {
    static readonly EVENT_NAME = "item_deposited";

    constructor(payload: ItemDepositedPayload) {
        super({ name: ItemDepositedEvent.EVENT_NAME, payload });
    }
}
