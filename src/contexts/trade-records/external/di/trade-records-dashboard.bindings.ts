import type { ContainerModuleLoadOptions } from "inversify";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { TradesPerformanceDaoDrizzle } from "../daos/trades-performance.dao.drizzle";
import type { AccountBalanceLookup } from "@/contexts/trading/bidding";
import { ACCOUNT_BALANCE_LOOKUP } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { AccountBalanceGatewayBiddingAdapter } from "../../infrastructure/gateways/account-balance.gateway.bidding-adapter";
import { ACCOUNT_BALANCE_GATEWAY, TRADES_PERFORMANCE_DAO } from "./trade-records-dashboard.identifiers";

export const bindTradeRecordsDashboard = ({ bind }: ContainerModuleLoadOptions): void => {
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
