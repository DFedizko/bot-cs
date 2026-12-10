import type { Timer } from "../../infrastructure/deferred-command/timer";

export class TimerTimeoutAdapter implements Timer {
    defer(task: () => void, delayMs: number): void {
        setTimeout(task, delayMs);
    }
}
