import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import type { SaleProgress } from "../sale-progress";
import type { DepositStatusChange } from "./deposit-status-change";

export class CreditedStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(
        private readonly progress: SaleProgress,
        private readonly eventBus: EventBus,
    ) {}

    async handle({ accountId, depositId, coinValue, reportedAt }: DepositStatusChange): Promise<void> {
        if (!this.progress.claimCredit(depositId)) return;
        try {
            const event = new DepositCreditedEvent({
                accountId,
                depositId,
                coinValue: coinValue ?? null,
                reportedAt: reportedAt ?? null,
            });
            await this.eventBus.publish([event]);
        } catch (error: unknown) {
            this.progress.releaseCredit(depositId);
            throw error;
        }
    }
}
