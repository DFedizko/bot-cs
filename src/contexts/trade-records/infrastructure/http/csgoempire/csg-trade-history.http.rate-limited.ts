import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { CsgTradeHistoryHttp } from "./csg-trade-history.http";
import type { GetTrade } from "./get-trade";
import type { GetTransactions } from "./get-transactions";

export class CsgTradeHistoryHttpRateLimited implements CsgTradeHistoryHttp {
    private static readonly FIRST_ATTEMPT = 1;

    constructor(
        private readonly http: CsgTradeHistoryHttp,
        private readonly backoff: RetryPolicy,
        private readonly timer: Timer,
    ) {}

    getTransactions(request: GetTransactions.Request): Promise<GetTransactions.Response> {
        return this.withBackoff(() => this.http.getTransactions(request));
    }

    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        return this.withBackoff(() => this.http.getTrade(request));
    }

    private async withBackoff<T>(
        call: () => Promise<T>,
        attempt = CsgTradeHistoryHttpRateLimited.FIRST_ATTEMPT,
    ): Promise<T> {
        try {
            return await call();
        } catch (error: unknown) {
            if (!this.isRateLimit(error) || !this.backoff.allowsAnotherAttemptAfter(attempt)) throw error;
            await this.wait(this.backoff.delayAfter(attempt));
            return this.withBackoff(call, attempt + 1);
        }
    }

    private isRateLimit(error: unknown): boolean {
        return error instanceof HttpError && error.httpStatus === HttpStatus.TOO_MANY_REQUESTS;
    }

    private wait(delayMs: number): Promise<void> {
        return new Promise((resolve) => this.timer.defer(resolve, delayMs));
    }
}
