import type { Clock } from "@/packages/application/clock";
import type { DeferredCommandQueue } from "@/packages/application/deferred-command-queue";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { EndTradeLockCommand } from "../../application/end-trade-lock/end-trade-lock.command";
import type { DatedTradeLock, TradeLocksDao } from "../../application/trade-locks.dao";

export class TradeLockEndScheduler {
    private static readonly FACT_SOURCE = "trade_lock_ended";
    private static readonly AT_ONCE = 0;
    private readonly scheduled = new Set<number>();

    constructor(
        private readonly locks: TradeLocksDao.FindEndingUntil,
        private readonly queue: DeferredCommandQueue,
        private readonly clock: Clock,
        private readonly timer: Timer,
        private readonly nextRunInMs: number,
    ) {}

    async schedule(accountId: number): Promise<void> {
        const now = this.clock.now();
        const ending = await this.locks.findEndingUntil(accountId, now + this.nextRunInMs);
        ending
            .filter(({ purchaseId }) => !this.scheduled.has(purchaseId))
            .forEach((lock) => this.unlockWhenItEnds(lock, now));
    }

    private unlockWhenItEnds(lock: DatedTradeLock, now: number): void {
        this.scheduled.add(lock.purchaseId);
        this.timer.defer(() => this.unlock(lock), Math.max(TradeLockEndScheduler.AT_ONCE, lock.endsAt - now));
    }

    private unlock({ purchaseId, endsAt }: DatedTradeLock): void {
        this.scheduled.delete(purchaseId);
        const command = new EndTradeLockCommand({ purchaseId, at: endsAt });
        this.queue.enqueue({ eventName: TradeLockEndScheduler.FACT_SOURCE, command });
    }
}
