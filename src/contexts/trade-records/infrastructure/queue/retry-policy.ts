export class RetryPolicy {
    private static readonly GROWTH = 2;
    private static readonly FIRST_RETRY = 1;

    constructor(
        readonly maxAttempts: number,
        private readonly baseDelayMs: number,
    ) {}

    allowsAnotherAttemptAfter(attempt: number): boolean {
        return attempt < this.maxAttempts;
    }

    delayAfter(attempt: number): number {
        return this.baseDelayMs * RetryPolicy.GROWTH ** (attempt - RetryPolicy.FIRST_RETRY);
    }
}
