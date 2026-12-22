import type { DashboardPeriod } from "./dashboard-period";
import type { TradesSummary } from "./trades-summary";

export type RequestedSummary = { period: DashboardPeriod; summary: TradesSummary };
