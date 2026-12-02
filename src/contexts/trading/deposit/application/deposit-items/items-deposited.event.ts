import { ApplicationEvent } from "@/packages/building-blocks/application-event";

export type ItemsDepositedPayload = {
    accountId: number;
    itemIds: number[];
};

export class ItemsDepositedEvent extends ApplicationEvent<ItemsDepositedPayload> {
    static readonly EVENT_NAME = "items_deposited";

    constructor(payload: ItemsDepositedPayload) {
        super({ name: ItemsDepositedEvent.EVENT_NAME, payload });
    }
}
