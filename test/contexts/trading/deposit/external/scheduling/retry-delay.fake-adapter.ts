import type { RetryDelay } from "@/contexts/trading/deposit/application/mark-sale-sent/retry-delay";
import type { ClockFakeAdapter } from "../../../../../packages/external/clock/clock.fake-adapter";

export class RetryDelayFakeAdapter implements RetryDelay {
    readonly waits: number[] = [];

    constructor(private readonly clock?: ClockFakeAdapter) {}

    async wait(milliseconds: number): Promise<void> {
        this.waits.push(milliseconds);
        this.clock?.advance(milliseconds);
    }
}
