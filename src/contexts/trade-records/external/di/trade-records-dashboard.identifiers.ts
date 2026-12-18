import { identifier } from "@/packages/external/di/identifier";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { SummarizeTradesQuery } from "../../application/summarize-trades/summarize-trades.query";
import type { SummarizeTradesResponse } from "../../application/summarize-trades/summarize-trades.response";
import type { ShowProfitOverTimeQuery } from "../../application/show-profit-over-time/show-profit-over-time.query";
import type { ShowProfitOverTimeResponse } from "../../application/show-profit-over-time/show-profit-over-time.response";
import type { ForecastCapitalQuery } from "../../application/forecast-capital/forecast-capital.query";
import type { ForecastCapitalResponse } from "../../application/forecast-capital/forecast-capital.response";
import type { TradesPerformanceDao } from "../../application/trades-performance.dao";
import type { AccountBalanceGateway } from "../../application/forecast-capital/account-balance.gateway";

export const TRADES_PERFORMANCE_DAO = identifier<TradesPerformanceDao>("TradesPerformanceDao");
export const ACCOUNT_BALANCE_GATEWAY = identifier<AccountBalanceGateway>("TradeRecordsAccountBalanceGateway");
export const SUMMARIZE_TRADES_HANDLER =
    identifier<QueryHandler<SummarizeTradesQuery, SummarizeTradesResponse>>("SummarizeTradesHandler");
export const SHOW_PROFIT_OVER_TIME_HANDLER =
    identifier<QueryHandler<ShowProfitOverTimeQuery, ShowProfitOverTimeResponse>>("ShowProfitOverTimeHandler");
export const FORECAST_CAPITAL_HANDLER =
    identifier<QueryHandler<ForecastCapitalQuery, ForecastCapitalResponse>>("ForecastCapitalHandler");
