import type { Timer } from "../../infrastructure/queue/timer";

export class TimerTimeoutAdapter implements Timer {
    defer(task: () => void, delayMs: number): void {
        setTimeout(task, delayMs);
    }
}
