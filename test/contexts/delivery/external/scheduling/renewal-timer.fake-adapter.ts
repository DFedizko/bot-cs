import type { ScheduledTask } from "@/contexts/delivery/infrastructure/tracking/scheduler";
import type { RenewalTimer } from "@/contexts/delivery/infrastructure/trade-tracking/renewal-timer";

type FakeTimeout = { delayMs: number; run: () => Promise<void>; cancelled: boolean };

export class RenewalTimerFakeAdapter implements RenewalTimer {
    private timeouts: FakeTimeout[] = [];

    after(delayMs: number, run: () => Promise<void>): ScheduledTask {
        const timeout: FakeTimeout = { delayMs, run, cancelled: false };
        this.timeouts.push(timeout);
        return { cancel: () => (timeout.cancelled = true) };
    }

    pendingDelays(): number[] {
        return this.pending().map((timeout) => timeout.delayMs);
    }

    async runPending(): Promise<void> {
        const due = this.pending();
        this.timeouts = [];
        await Promise.all(due.map((timeout) => timeout.run()));
    }

    private pending(): FakeTimeout[] {
        return this.timeouts.filter((timeout) => !timeout.cancelled);
    }
}
