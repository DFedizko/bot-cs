import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { DashboardPeriod } from "../../model/dashboard-period";
import type { ForecastMonths } from "../../model/forecast-months";
import type { DashboardService } from "../ports/dashboard.service";
import { dashboardKey } from "./dashboard-key";
import { keepSameAccount } from "./keep-same-account";

export function useCapitalForecastQuery(
    service: DashboardService,
    accountId: string,
    period: DashboardPeriod,
    months: ForecastMonths,
    currency: Currency,
) {
    return useQuery({
        queryKey: [...dashboardKey(accountId, "capital-forecast", period, currency), months],
        queryFn: () => service.forecast(accountId, period, months, currency),
        placeholderData: keepSameAccount(accountId),
    });
}
