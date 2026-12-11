import type { Timer } from "@/packages/infrastructure/deferred-command/timer";

type HeldTask = { task: () => void; delayMs: number };

export class HeldTimerFakeAdapter implements Timer {
    private readonly held: HeldTask[] = [];

    get delays(): number[] {
        return this.held.map(({ delayMs }) => delayMs);
    }

    defer(task: () => void, delayMs: number): void {
        this.held.push({ task, delayMs });
    }

    runNext(): void {
        this.held.shift()?.task();
    }
}
