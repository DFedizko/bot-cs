import type { Clock } from "@/packages/application/clock";
import { RecordTradeLockEndCommand } from "../record-trade-lock-end/record-trade-lock-end.command";
import type { DatedTradeLock, TradeLocksDao } from "../trade-locks.dao";
import type { FactQueue } from "./fact-queue";
import type { TradeLockEndsGateway } from "./trade-lock-ends.gateway";
import { TradesReconciler } from "./trades.reconciler";

export class TradeLockEndsReconciler {
    constructor(
        private readonly locks: TradeLocksDao.FindWithoutEnd,
        private readonly lockEnds: TradeLockEndsGateway,
        private readonly queue: FactQueue,
        private readonly clock: Clock,
    ) {}

    async reconcile(accountId: number): Promise<void> {
        const missing = new Set(await this.locks.findWithoutEnd(accountId));
        if (missing.size === 0) return;
        const reported = await this.lockEnds.readLockEnds();
        reported.filter(({ purchaseId }) => missing.has(purchaseId)).forEach((lock) => this.enqueue(lock));
        await this.queue.whenIdle();
    }

    private enqueue({ purchaseId, endsAt }: DatedTradeLock): void {
        const command = new RecordTradeLockEndCommand({ purchaseId, tradeLockEndsAt: endsAt, at: this.clock.now() });
        this.queue.enqueue({ eventName: TradesReconciler.FACT_SOURCE, command });
    }
}
