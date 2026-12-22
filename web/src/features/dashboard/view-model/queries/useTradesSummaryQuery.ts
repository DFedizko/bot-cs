import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { PeriodRequest } from "../../model/period-request";
import type { RequestedSummary } from "../../model/requested-summary";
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
        queryFn: async (): Promise<RequestedSummary> => {
            const period = request.resolve();
            return { period, summary: await service.summarize(accountId, period, currency) };
        },
        placeholderData: keepSameAccount(accountId),
    });
}
