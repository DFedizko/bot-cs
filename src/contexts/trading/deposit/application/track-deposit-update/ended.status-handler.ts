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
        const { accountId, depositId } = change;
        await this.then.handle(change);
        await this.eventBus.publish([new DepositEndedEvent({ accountId, depositId, ending: this.ending })]);
    }
}
