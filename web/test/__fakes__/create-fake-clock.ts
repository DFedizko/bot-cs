import type { Clock } from "@/features/trades";

type Repeating = { task: () => void; intervalMs: number; nextAt: number };

export const FAKE_CLOCK_NOW = Date.parse("2026-12-21T18:30:00.000Z");

export const createFakeClock = (startsAt = FAKE_CLOCK_NOW) => {
    let now = startsAt;
    const repeating = new Set<Repeating>();
    const nextUntil = (until: number) =>
        [...repeating].filter(({ nextAt }) => nextAt <= until).sort((one, other) => one.nextAt - other.nextAt)[0];
    const runUntil = (until: number): void => {
        const next = nextUntil(until) as Repeating | undefined;
        if (!next) return;
        now = next.nextAt;
        next.nextAt += next.intervalMs;
        next.task();
        runUntil(until);
    };
    const clock: Clock = {
        now: () => now,
        every: (intervalMs, task) => {
            const started = { task, intervalMs, nextAt: now + intervalMs };
            repeating.add(started);
            return () => void repeating.delete(started);
        },
    };
    return {
        ...clock,
        running: () => repeating.size,
        advance: (ms: number) => {
            const until = now + ms;
            runUntil(until);
            now = until;
        },
    };
};

export type FakeClock = ReturnType<typeof createFakeClock>;
