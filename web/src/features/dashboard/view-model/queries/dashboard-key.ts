import type { Currency } from "@/shared/model/currency/currency";
import type { DashboardPeriod } from "../../model/dashboard-period";

export const dashboardKey = (accountId: string, part: string, period: DashboardPeriod, currency: Currency) =>
    [
        "dashboard",
        accountId,
        part,
        currency,
        period.from.toISOString(),
        period.to.toISOString(),
        period.timeZone,
    ] as const;
