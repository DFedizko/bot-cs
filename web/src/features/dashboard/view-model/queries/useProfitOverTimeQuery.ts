import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { PeriodRequest } from "../../model/period-request";
import type { DashboardService } from "../ports/dashboard.service";
import { dashboardKey } from "./dashboard-key";
import { keepSameAccount } from "./keep-same-account";

export function useProfitOverTimeQuery(
    service: DashboardService,
    accountId: string,
    request: PeriodRequest,
    currency: Currency,
) {
    return useQuery({
        queryKey: dashboardKey(accountId, "profit-over-time", request, currency),
        queryFn: () => service.chartProfit(accountId, request.resolve(), currency),
        placeholderData: keepSameAccount(accountId),
    });
}
