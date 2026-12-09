import type { Timer } from "@/contexts/trade-records/infrastructure/queue/timer";

export class TimerFakeAdapter implements Timer {
    readonly delays: number[] = [];

    defer(task: () => void, delayMs: number): void {
        this.delays.push(delayMs);
        queueMicrotask(task);
    }
}
