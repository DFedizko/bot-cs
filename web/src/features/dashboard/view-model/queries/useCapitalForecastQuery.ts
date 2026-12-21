import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { PeriodRequest } from "../../model/period-request";
import type { ForecastMonths } from "../../model/forecast-months";
import type { DashboardService } from "../ports/dashboard.service";
import { dashboardKey } from "./dashboard-key";
import { keepSameAccount } from "./keep-same-account";

export function useCapitalForecastQuery(
    service: DashboardService,
    accountId: string,
    request: PeriodRequest,
    months: ForecastMonths,
    currency: Currency,
) {
    return useQuery({
        queryKey: [...dashboardKey(accountId, "capital-forecast", request, currency), months],
        queryFn: () => service.forecast(accountId, request.resolve(), months, currency),
        placeholderData: keepSameAccount(accountId),
    });
}
