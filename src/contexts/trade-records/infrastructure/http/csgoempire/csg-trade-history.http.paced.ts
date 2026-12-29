import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { CsgTradeHistoryHttp } from "./csg-trade-history.http";
import type { GetActiveTrades } from "./get-active-trades";
import type { GetTrade } from "./get-trade";
import type { GetTransactions } from "./get-transactions";

export class CsgTradeHistoryHttpPaced implements CsgTradeHistoryHttp {
    private static readonly PAGE_PACE_MS = 10_000;
    private static readonly TRADE_PACE_MS = 1_000;
    private lastTurn: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly http: CsgTradeHistoryHttp,
        private readonly timer: Timer,
    ) {}

    getTransactions(request: GetTransactions.Request): Promise<GetTransactions.Response> {
        return this.inTurn(CsgTradeHistoryHttpPaced.PAGE_PACE_MS, () => this.http.getTransactions(request));
    }

    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        return this.inTurn(CsgTradeHistoryHttpPaced.TRADE_PACE_MS, () => this.http.getTrade(request));
    }

    getActiveTrades(): Promise<GetActiveTrades.Response> {
        return this.inTurn(CsgTradeHistoryHttpPaced.TRADE_PACE_MS, () => this.http.getActiveTrades());
    }

    private inTurn<T>(paceMs: number, call: () => Promise<T>): Promise<T> {
        const turn = this.lastTurn.then(() => this.waitThePace(paceMs)).then(call);
        this.lastTurn = turn.catch(() => undefined);
        return turn;
    }

    private waitThePace(paceMs: number): Promise<void> {
        return new Promise((resolve) => this.timer.defer(resolve, paceMs));
    }
}
