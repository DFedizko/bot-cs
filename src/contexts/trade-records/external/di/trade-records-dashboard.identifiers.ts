import { identifier } from "@/packages/external/di/identifier";
import type { TradesPerformanceDao } from "../../application/trades-performance.dao";
import type { AccountBalanceGateway } from "../../application/forecast-capital/account-balance.gateway";

export const TRADES_PERFORMANCE_DAO = identifier<TradesPerformanceDao>("TradesPerformanceDao");
export const ACCOUNT_BALANCE_GATEWAY = identifier<AccountBalanceGateway>("TradeRecordsAccountBalanceGateway");
