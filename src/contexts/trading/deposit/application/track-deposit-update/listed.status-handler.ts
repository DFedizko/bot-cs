import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import type { DepositStatusChange } from "./deposit-status-change";

export class ListedStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(private readonly eventBus: EventBus) {}

    async handle({ accountId, depositId, assetId, marketName, coinValue }: DepositStatusChange): Promise<void> {
        if (assetId === undefined || marketName === undefined || coinValue === undefined) return;
        await this.eventBus.publish([
            new ItemDepositedEvent({
                accountId,
                depositId,
                assetId,
                marketHashName: marketName,
                priceCents: coinValue,
            }),
        ]);
    }
}
