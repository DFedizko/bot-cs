import type { Command } from "@/packages/building-blocks/command";
import type { Logger } from "@/packages/application/logger";
import type { TradeTrackingRenewals } from "../../application/renew-trade-tracking/trade-tracking-renewals";
import { RenewTradeTrackingCommand } from "../../application/renew-trade-tracking/renew-trade-tracking.command";
import type { ScheduledTask } from "../tracking/scheduler";
import type { Clock } from "../tracking/clock";
import type { RenewalTimer } from "./renewal-timer";

export type RenewalBackoff = { firstRetryMs: number; maxRetryMs: number };
export type RenewalRuntime = { dispatch: (command: Command) => Promise<void>; clock: Clock; logger: Logger };

const NO_FAILURES = 0;
const BACKOFF_FACTOR = 2;
const IMMEDIATELY = 0;
const MAX_PLANNED_DELAY_MS = 24 * 60 * 60 * 1000;

export class TradeTrackingRenewalsTimerAdapter implements TradeTrackingRenewals {
    private readonly planned = new Map<number, ScheduledTask>();
    private readonly failures = new Map<number, number>();

    constructor(
        private readonly timer: RenewalTimer,
        private readonly runtime: RenewalRuntime,
        private readonly backoff: RenewalBackoff,
    ) {}

    renewAt(accountId: number, atMs: number): void {
        this.failures.delete(accountId);
        this.plan(accountId, this.delayUntil(atMs));
    }

    retryLater(accountId: number): number {
        const failures = (this.failures.get(accountId) ?? NO_FAILURES) + 1;
        this.failures.set(accountId, failures);
        this.plan(accountId, this.retryDelayAfter(failures));
        return failures;
    }

    private delayUntil(atMs: number): number {
        const delayMs = Math.max(IMMEDIATELY, atMs - this.runtime.clock.now());
        return Math.min(delayMs, MAX_PLANNED_DELAY_MS);
    }

    private plan(accountId: number, delayMs: number): void {
        this.planned.get(accountId)?.cancel();
        this.planned.set(
            accountId,
            this.timer.after(delayMs, () => this.renew(accountId)),
        );
    }

    private async renew(accountId: number): Promise<void> {
        this.planned.delete(accountId);
        try {
            await this.runtime.dispatch(new RenewTradeTrackingCommand(accountId));
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            this.runtime.logger.error(`Could not run the trade tracking renewal of account "${accountId}": ${reason}`);
        }
    }

    private retryDelayAfter(failures: number): number {
        const delayMs = this.backoff.firstRetryMs * BACKOFF_FACTOR ** (failures - 1);
        return Math.min(delayMs, this.backoff.maxRetryMs);
    }
}
