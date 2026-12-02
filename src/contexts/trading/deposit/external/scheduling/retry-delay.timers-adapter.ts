import type { RetryDelay } from "../../application/mark-sale-sent/retry-delay";

export class RetryDelayTimersAdapter implements RetryDelay {
    wait(milliseconds: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, milliseconds));
    }
}
