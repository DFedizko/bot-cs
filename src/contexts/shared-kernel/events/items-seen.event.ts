import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type ItemsSeenPayload = { accountId: number; count: number; latestName: string; at: number };

export class ItemsSeenEvent extends IntegrationEvent<ItemsSeenPayload> {
    static readonly EVENT_NAME = "items_seen";

    constructor(payload: ItemsSeenPayload) {
        super({ name: ItemsSeenEvent.EVENT_NAME, payload });
    }
}
