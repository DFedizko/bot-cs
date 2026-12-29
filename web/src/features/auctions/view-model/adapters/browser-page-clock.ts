import type { Cancel, PageClock } from "../ports/page-clock";

export class BrowserPageClock implements PageClock {
    elapsed(): number {
        return performance.now();
    }

    onNextFrame(run: () => void): Cancel {
        const frame = requestAnimationFrame(run);
        return () => cancelAnimationFrame(frame);
    }

    every(periodMs: number, run: () => void): Cancel {
        const interval = setInterval(run, periodMs);
        return () => clearInterval(interval);
    }

    after(delayMs: number, run: () => void): Cancel {
        const timeout = setTimeout(run, delayMs);
        return () => clearTimeout(timeout);
    }
}
