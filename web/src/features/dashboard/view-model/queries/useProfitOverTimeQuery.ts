import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { DashboardPeriod } from "../../model/dashboard-period";
import type { DashboardService } from "../ports/dashboard.service";
import { dashboardKey } from "./dashboard-key";
import { keepSameAccount } from "./keep-same-account";

export function useProfitOverTimeQuery(
    service: DashboardService,
    accountId: string,
    period: DashboardPeriod,
    currency: Currency,
) {
    return useQuery({
        queryKey: dashboardKey(accountId, "profit-over-time", period, currency),
        queryFn: () => service.chartProfit(accountId, period, currency),
        placeholderData: keepSameAccount(accountId),
    });
}
