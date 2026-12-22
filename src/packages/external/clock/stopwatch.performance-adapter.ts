import type { ElapsedMs, Stopwatch } from "@/packages/application/stopwatch";

const MICROSECOND_PRECISION = 1000;

export class StopwatchPerformanceAdapter implements Stopwatch {
    start(): ElapsedMs {
        const startedAt = performance.now();
        return () => Math.round((performance.now() - startedAt) * MICROSECOND_PRECISION) / MICROSECOND_PRECISION;
    }
}
