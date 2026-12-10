import type { Timer } from "@/packages/infrastructure/deferred-command/timer";

export class TimerFakeAdapter implements Timer {
    readonly delays: number[] = [];

    defer(task: () => void, delayMs: number): void {
        this.delays.push(delayMs);
        queueMicrotask(task);
    }
}
