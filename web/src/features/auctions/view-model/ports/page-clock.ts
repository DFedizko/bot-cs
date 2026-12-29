import { definePort } from "@/shared/lib/define-port";

const PAGE_CLOCK_PORT = "PageClock";

export type Cancel = () => void;

export interface PageClock {
    elapsed: () => number;
    onNextFrame: (run: () => void) => Cancel;
    every: (periodMs: number, run: () => void) => Cancel;
    after: (delayMs: number, run: () => void) => Cancel;
}

export const { Provider: PageClockProvider, usePort: usePageClock } = definePort<PageClock>(PAGE_CLOCK_PORT);
