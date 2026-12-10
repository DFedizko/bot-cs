import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import type { DepositStatusChange } from "./deposit-status-change";

export class ReversibleStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(private readonly eventBus: EventBus) {}

    async handle({ accountId, depositId, reversalWindowEndsAt, reportedAt }: DepositStatusChange): Promise<void> {
        await this.eventBus.publish([
            new DepositReversibleEvent({
                accountId,
                depositId,
                reversalWindowEndsAt: reversalWindowEndsAt ?? null,
                reportedAt: reportedAt ?? null,
            }),
        ]);
    }
}
