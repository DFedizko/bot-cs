import type { Clock } from "@/packages/application/clock";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { CsgTradeHistoryHttp } from "./csg-trade-history.http";
import type { GetActiveTrades } from "./get-active-trades";
import type { GetTrade } from "./get-trade";
import type { GetTransactions } from "./get-transactions";

type Block = { error: HttpError; endsAt: number };

export class CsgTradeHistoryHttpRateLimited implements CsgTradeHistoryHttp {
    private static readonly BLOCK_MS = 60_000;
    private block: Block | undefined;

    constructor(
        private readonly http: CsgTradeHistoryHttp,
        private readonly clock: Clock,
    ) {}

    getTransactions(request: GetTransactions.Request): Promise<GetTransactions.Response> {
        return this.unlessBlocked(() => this.http.getTransactions(request));
    }

    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        return this.unlessBlocked(() => this.http.getTrade(request));
    }

    getActiveTrades(): Promise<GetActiveTrades.Response> {
        return this.unlessBlocked(() => this.http.getActiveTrades());
    }

    private async unlessBlocked<T>(call: () => Promise<T>): Promise<T> {
        if (this.block && this.clock.now() < this.block.endsAt) throw this.block.error;
        try {
            return await call();
        } catch (error: unknown) {
            if (this.isRateLimit(error)) this.startBlock(error);
            throw error;
        }
    }

    private isRateLimit(error: unknown): error is HttpError {
        return error instanceof HttpError && error.httpStatus === HttpStatus.TOO_MANY_REQUESTS;
    }

    private startBlock(error: HttpError): void {
        this.block = { error, endsAt: this.clock.now() + CsgTradeHistoryHttpRateLimited.BLOCK_MS };
    }
}
