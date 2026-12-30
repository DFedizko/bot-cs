import type { Clock } from "../ports/clock";

export class BrowserClock implements Clock {
    now(): number {
        return Date.now();
    }

    every(intervalMs: number, task: () => void): () => void {
        const interval = setInterval(task, intervalMs);
        return () => clearInterval(interval);
    }
}
