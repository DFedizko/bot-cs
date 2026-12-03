import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { DepositStatusChange } from "./deposit-status-change";

export class NoOpStatusHandler implements StrategyHandler<DepositStatusChange> {
    async handle(): Promise<void> {}
}
