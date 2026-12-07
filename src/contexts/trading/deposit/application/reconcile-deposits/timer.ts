export interface ScheduledTask {
    cancel(): void;
}

export interface Timer {
    after(delayMs: number, task: () => Promise<void>): ScheduledTask;
}
