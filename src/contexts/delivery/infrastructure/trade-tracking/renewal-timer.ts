import type { ScheduledTask } from "../tracking/scheduler";

export interface RenewalTimer {
    after(delayMs: number, task: () => Promise<void>): ScheduledTask;
}
