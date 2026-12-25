import { SteamLoginError } from "./errors/steam-login.error";

export type SteamRetryOptions = {
    baseDelayMs: number;
    maxAttempts: number;
    sleep: (ms: number) => Promise<void>;
};

export type SteamRetryListener = (error: Error, delayMs: number) => void;

const TEMPORARY_ERRORS = /429|rate ?limit|not logged in|notloggedon|session expired|timed? ?out|econnreset/i;
const FIRST_ATTEMPT = 1;
const BACKOFF_FACTOR = 2;

export class SteamRetry {
    constructor(private readonly options: SteamRetryOptions) {}

    once(): SteamRetry {
        return new SteamRetry({ ...this.options, maxAttempts: FIRST_ATTEMPT });
    }

    run<T>(action: () => Promise<T>, onRetry: SteamRetryListener = () => {}): Promise<T> {
        return this.attempt(action, onRetry, FIRST_ATTEMPT);
    }

    private async attempt<T>(action: () => Promise<T>, onRetry: SteamRetryListener, attempt: number): Promise<T> {
        try {
            return await action();
        } catch (error) {
            if (!this.shouldRetry(error, attempt)) throw error;
            const delayMs = this.delayFor(attempt);
            onRetry(error as Error, delayMs);
            await this.options.sleep(delayMs);
            return this.attempt(action, onRetry, attempt + 1);
        }
    }

    private shouldRetry(error: unknown, attempt: number): boolean {
        if (error instanceof SteamLoginError || !(error instanceof Error)) return false;
        return attempt < this.options.maxAttempts && TEMPORARY_ERRORS.test(error.message);
    }

    private delayFor(attempt: number): number {
        return this.options.baseDelayMs * BACKOFF_FACTOR ** (attempt - FIRST_ATTEMPT);
    }
}
