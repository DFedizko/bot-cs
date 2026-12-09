import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import type { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import type { DepositStatusChange } from "./deposit-status-change";

export class EndedStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(
        private readonly ending: DepositEnding,
        private readonly then: StrategyHandler<DepositStatusChange>,
        private readonly eventBus: EventBus,
    ) {}

    async handle(change: DepositStatusChange): Promise<void> {
        const outcomes = await Promise.allSettled([this.then.handle(change), this.announce(change)]);
        const failure = outcomes.find((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected");
        if (failure) throw failure.reason;
    }

    private announce({ accountId, depositId, reportedAt }: DepositStatusChange): Promise<void> {
        const ending = this.ending;
        return this.eventBus.publish([
            new DepositEndedEvent({ accountId, depositId, ending, reportedAt: reportedAt ?? null }),
        ]);
    }
}
