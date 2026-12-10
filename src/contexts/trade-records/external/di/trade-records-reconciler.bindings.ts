import type { ContainerModuleLoadOptions } from "inversify";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { CsgTradeHistoryHttp } from "../../infrastructure/http/csgoempire/csg-trade-history.http";
import { CsgTradeHistoryHttpRateLimited } from "../../infrastructure/http/csgoempire/csg-trade-history.http.rate-limited";
import { TradeHistoryGatewayCsgAdapter } from "../../infrastructure/gateways/trade-history.gateway.csg-adapter";
import { CsgTradeHistoryHttpAdapter } from "../http/csgoempire/csg-trade-history.http.adapter";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_BACKOFF,
    TRADE_HISTORY_GATEWAY,
    TRADE_RECORD_TIMER,
} from "./trade-records.identifiers";

const RATE_LIMIT_ATTEMPTS = 5;
const RATE_LIMIT_FIRST_WAIT_MS = 1_000;

export const bindTradeRecordReconciler = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(CSG_TRADE_HISTORY_HTTP)
        .toResolvedValue((client: HttpClient) => new CsgTradeHistoryHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
        .inSingletonScope();
    bind(TRADE_HISTORY_BACKOFF).toConstantValue(new RetryPolicy(RATE_LIMIT_ATTEMPTS, RATE_LIMIT_FIRST_WAIT_MS));
    bind(TRADE_HISTORY_GATEWAY)
        .toResolvedValue(
            (http: CsgTradeHistoryHttp, backoff: RetryPolicy, timer: Timer) =>
                new TradeHistoryGatewayCsgAdapter(new CsgTradeHistoryHttpRateLimited(http, backoff, timer)),
            [CSG_TRADE_HISTORY_HTTP, TRADE_HISTORY_BACKOFF, TRADE_RECORD_TIMER],
        )
        .inSingletonScope();
};
