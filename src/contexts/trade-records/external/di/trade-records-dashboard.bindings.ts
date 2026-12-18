import type { ContainerModuleLoadOptions } from "inversify";
import { CLOCK, QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { Clock } from "@/packages/application/clock";
import type { AccountBalanceLookup } from "@/contexts/trading/bidding";
import { ACCOUNT_BALANCE_LOOKUP } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import type { TradesPerformanceDao } from "../../application/trades-performance.dao";
import type { AccountBalanceGateway } from "../../application/forecast-capital/account-balance.gateway";
import { SummarizeTradesQueryHandler } from "../../application/summarize-trades/summarize-trades.query-handler";
import { ShowProfitOverTimeQueryHandler } from "../../application/show-profit-over-time/show-profit-over-time.query-handler";
import { ForecastCapitalQueryHandler } from "../../application/forecast-capital/forecast-capital.query-handler";
import { AccountBalanceGatewayBiddingAdapter } from "../../infrastructure/gateways/account-balance.gateway.bidding-adapter";
import { TradesPerformanceDaoDrizzle } from "../daos/trades-performance.dao.drizzle";
import {
    ACCOUNT_BALANCE_GATEWAY,
    FORECAST_CAPITAL_HANDLER,
    SHOW_PROFIT_OVER_TIME_HANDLER,
    SUMMARIZE_TRADES_HANDLER,
    TRADES_PERFORMANCE_DAO,
} from "./trade-records-dashboard.identifiers";

const QUERY_HANDLERS = [SUMMARIZE_TRADES_HANDLER, SHOW_PROFIT_OVER_TIME_HANDLER, FORECAST_CAPITAL_HANDLER];

const bindReading = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADES_PERFORMANCE_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradesPerformanceDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(ACCOUNT_BALANCE_GATEWAY)
        .toResolvedValue(
            (lookup: AccountBalanceLookup) => new AccountBalanceGatewayBiddingAdapter(lookup),
            [ACCOUNT_BALANCE_LOOKUP],
        )
        .inSingletonScope();
};

const bindHandlers = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(SUMMARIZE_TRADES_HANDLER)
        .toResolvedValue((dao: TradesPerformanceDao) => new SummarizeTradesQueryHandler(dao), [TRADES_PERFORMANCE_DAO])
        .inSingletonScope();
    bind(SHOW_PROFIT_OVER_TIME_HANDLER)
        .toResolvedValue(
            (dao: TradesPerformanceDao) => new ShowProfitOverTimeQueryHandler(dao),
            [TRADES_PERFORMANCE_DAO],
        )
        .inSingletonScope();
    bind(FORECAST_CAPITAL_HANDLER)
        .toResolvedValue(
            (dao: TradesPerformanceDao, balances: AccountBalanceGateway, clock: Clock) =>
                new ForecastCapitalQueryHandler(dao, balances, clock),
            [TRADES_PERFORMANCE_DAO, ACCOUNT_BALANCE_GATEWAY, CLOCK],
        )
        .inSingletonScope();
    QUERY_HANDLERS.forEach((handler) => bind(QUERY_HANDLER).toService(handler));
};

export const bindTradeRecordsDashboard = (options: ContainerModuleLoadOptions): void => {
    bindReading(options);
    bindHandlers(options);
};
