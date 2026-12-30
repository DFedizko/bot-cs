import type { GetActiveTrades } from "./get-active-trades";
import type { GetTrade } from "./get-trade";
import type { GetTransactions } from "./get-transactions";

export interface CsgTradeHistoryHttp {
    getTransactions(request: GetTransactions.Request): Promise<GetTransactions.Response>;
    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse>;
    getActiveTrades(): Promise<GetActiveTrades.Response>;
}
