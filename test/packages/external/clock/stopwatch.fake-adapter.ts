import type { ElapsedMs, Stopwatch } from "@/packages/application/stopwatch";

export const FAKE_ELAPSED_MS = 42;

export class StopwatchFakeAdapter implements Stopwatch {
    constructor(private readonly elapsedMs: number = FAKE_ELAPSED_MS) {}

    start(): ElapsedMs {
        return () => this.elapsedMs;
    }
}
