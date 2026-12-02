import type { EventListener } from "@/packages/application/event-listener";
import { ItemsDepositedEvent } from "../deposit-items/items-deposited.event";
import type { DepositReconciler } from "./deposit.reconciler";

export class OnItemsDepositedReconcile implements EventListener<ItemsDepositedEvent> {
    constructor(private readonly reconciler: DepositReconciler) {}

    subscribedTo(): string {
        return ItemsDepositedEvent.EVENT_NAME;
    }

    async on(event: ItemsDepositedEvent): Promise<void> {
        await this.reconciler.reconcile(event.payload.accountId);
    }
}
