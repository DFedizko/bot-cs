import { definePort } from "@/shared/lib/define-port";

const CLOCK_PORT = "Clock";

export interface Clock {
    now: () => number;
    every: (intervalMs: number, task: () => void) => () => void;
}

export const { Provider: ClockProvider, usePort: useClock } = definePort<Clock>(CLOCK_PORT);
