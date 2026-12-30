import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type ItemInspectedPayload = ItemInspection & {
    accountId: number;
    purchaseId: number;
};

export class ItemInspectedEvent extends IntegrationEvent<ItemInspectedPayload> {
    static readonly EVENT_NAME = "item_inspected";

    constructor(payload: ItemInspectedPayload) {
        super({ name: ItemInspectedEvent.EVENT_NAME, payload });
    }
}
