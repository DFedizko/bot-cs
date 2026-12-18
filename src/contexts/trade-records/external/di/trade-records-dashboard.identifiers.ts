import { identifier } from "@/packages/external/di/identifier";
import type { TradesPerformanceDao } from "../../application/trades-performance.dao";

export const TRADES_PERFORMANCE_DAO = identifier<TradesPerformanceDao>("TradesPerformanceDao");
