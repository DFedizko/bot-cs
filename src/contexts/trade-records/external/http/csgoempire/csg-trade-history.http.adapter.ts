import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { CsgTradeHistoryHttp } from "../../../infrastructure/http/csgoempire/csg-trade-history.http";
import type { GetTrade } from "../../../infrastructure/http/csgoempire/get-trade";
import type { GetTransactions } from "../../../infrastructure/http/csgoempire/get-transactions";

const TRANSACTIONS_PATH = "/user/transactions";
const TRADE_PATH = "/trading/user/trade";

export class CsgTradeHistoryHttpAdapter implements CsgTradeHistoryHttp {
    constructor(private readonly httpClient: HttpClient) {}

    getTransactions({ page }: GetTransactions.Request): Promise<GetTransactions.Response> {
        return this.httpClient.get<GetTransactions.Response>(`${TRANSACTIONS_PATH}?page=${page}`);
    }

    getTrade({ id, type }: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        return this.httpClient.get<GetTrade.Response | GetTrade.NotFoundResponse>(`${TRADE_PATH}/${id}/${type}`);
    }
}
