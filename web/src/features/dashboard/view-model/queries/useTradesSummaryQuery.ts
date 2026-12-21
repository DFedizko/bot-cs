import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { PeriodRequest } from "../../model/period-request";
import type { DashboardService } from "../ports/dashboard.service";
import { dashboardKey } from "./dashboard-key";
import { keepSameAccount } from "./keep-same-account";

export function useTradesSummaryQuery(
    service: DashboardService,
    accountId: string,
    request: PeriodRequest,
    currency: Currency,
) {
    return useQuery({
        queryKey: dashboardKey(accountId, "summary", request, currency),
        queryFn: () => service.summarize(accountId, request.resolve(), currency),
        placeholderData: keepSameAccount(accountId),
    });
}
