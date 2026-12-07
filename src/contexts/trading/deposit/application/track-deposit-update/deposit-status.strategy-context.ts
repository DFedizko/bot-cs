import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { DepositStatus } from "../deposit-status";
import type { DepositStatusChange } from "./deposit-status-change";

export type DepositStatusHandlers = Record<DepositStatus, StrategyHandler<DepositStatusChange>>;

export class DepositStatusStrategyContext implements StrategyContext<DepositStatusChange> {
    constructor(
        private readonly handlers: DepositStatusHandlers,
        private readonly fallback: StrategyHandler<DepositStatusChange>,
    ) {}

    execute(change: DepositStatusChange): Promise<void> {
        return this.handlerOf(change.status).handle(change);
    }

    private handlerOf(status?: number): StrategyHandler<DepositStatusChange> {
        return this.isKnown(status) ? this.handlers[status] : this.fallback;
    }

    private isKnown(status?: number): status is DepositStatus {
        return status !== undefined && Object.hasOwn(this.handlers, status);
    }
}
