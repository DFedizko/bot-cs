import type { ScheduledTask, Timer } from "@/contexts/trading/deposit/application/reconcile-deposits/timer";

type PendingTask = { delayMs: number; task: () => Promise<void>; cancelled: boolean };

export class TimerFakeAdapter implements Timer {
    private readonly tasks: PendingTask[] = [];

    after(delayMs: number, task: () => Promise<void>): ScheduledTask {
        const pending = { delayMs, task, cancelled: false };
        this.tasks.push(pending);
        return { cancel: () => (pending.cancelled = true) };
    }

    pending(): PendingTask[] {
        return this.tasks.filter((pending) => !pending.cancelled);
    }

    async fireAll(): Promise<void> {
        const due = this.pending();
        due.forEach((pending) => (pending.cancelled = true));
        await Promise.all(due.map((pending) => pending.task()));
    }
}
