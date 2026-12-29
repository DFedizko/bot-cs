import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import type { DepositStatusChange } from "./deposit-status-change";

export class ListedStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(private readonly eventBus: EventBus) {}

    async handle(change: DepositStatusChange): Promise<void> {
        const { accountId, depositId, assetId, marketName, coinValue, recommendedCents, reportedAt } = change;
        if (assetId === undefined || marketName === undefined || coinValue === undefined) return;
        await this.eventBus.publish([
            new ItemDepositedEvent({
                accountId,
                depositId,
                assetId,
                marketHashName: marketName,
                priceCents: coinValue,
                recommendedCents: recommendedCents ?? null,
                reportedAt: reportedAt ?? null,
            }),
        ]);
    }
}
