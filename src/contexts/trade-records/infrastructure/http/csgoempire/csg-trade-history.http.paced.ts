import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { CsgTradeHistoryHttp } from "./csg-trade-history.http";
import type { GetTrade } from "./get-trade";
import type { GetTransactions } from "./get-transactions";

export class CsgTradeHistoryHttpPaced implements CsgTradeHistoryHttp {
    static readonly PACE_MS = 1_000;
    private lastTurn: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly http: CsgTradeHistoryHttp,
        private readonly timer: Timer,
    ) {}

    getTransactions(request: GetTransactions.Request): Promise<GetTransactions.Response> {
        return this.inTurn(() => this.http.getTransactions(request));
    }

    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        return this.inTurn(() => this.http.getTrade(request));
    }

    private inTurn<T>(call: () => Promise<T>): Promise<T> {
        const turn = this.lastTurn.then(() => this.waitThePace()).then(call);
        this.lastTurn = turn.catch(() => undefined);
        return turn;
    }

    private waitThePace(): Promise<void> {
        return new Promise((resolve) => this.timer.defer(resolve, CsgTradeHistoryHttpPaced.PACE_MS));
    }
}
