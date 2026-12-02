import type { ScheduledTask, Timer } from "../../application/reconcile-deposits/timer";

export class TimerTimeoutAdapter implements Timer {
    after(delayMs: number, task: () => Promise<void>): ScheduledTask {
        const timeout = setTimeout(() => void task(), delayMs);
        return { cancel: () => clearTimeout(timeout) };
    }
}
