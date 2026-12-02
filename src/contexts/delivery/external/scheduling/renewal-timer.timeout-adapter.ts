import type { ScheduledTask } from "../../infrastructure/tracking/scheduler";
import type { RenewalTimer } from "../../infrastructure/trade-tracking/renewal-timer";

export class RenewalTimerTimeoutAdapter implements RenewalTimer {
    after(delayMs: number, task: () => Promise<void>): ScheduledTask {
        const timer = setTimeout(() => void task(), delayMs);
        return { cancel: () => clearTimeout(timer) };
    }
}
