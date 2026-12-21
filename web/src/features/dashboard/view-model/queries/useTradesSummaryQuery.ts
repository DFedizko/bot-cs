import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { DashboardPeriod } from "../../model/dashboard-period";
import type { DashboardService } from "../ports/dashboard.service";
import { dashboardKey } from "./dashboard-key";
import { keepSameAccount } from "./keep-same-account";

export function useTradesSummaryQuery(
    service: DashboardService,
    accountId: string,
    period: DashboardPeriod,
    currency: Currency,
) {
    return useQuery({
        queryKey: dashboardKey(accountId, "summary", period, currency),
        queryFn: () => service.summarize(accountId, period, currency),
        placeholderData: keepSameAccount(accountId),
    });
}
