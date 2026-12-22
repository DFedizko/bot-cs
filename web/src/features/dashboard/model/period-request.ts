import type { DashboardPeriod } from "./dashboard-period";

export type PeriodRequest = { key: string; resolve: () => DashboardPeriod };
