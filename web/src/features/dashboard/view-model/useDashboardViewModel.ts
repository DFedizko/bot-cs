import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import type { DashboardSearch } from "../model/dashboard-search";
import type { ForecastMonths } from "../model/forecast-months";
import { useCapitalForecast } from "./hooks/useCapitalForecast";
import { useDashboardPeriod } from "./hooks/useDashboardPeriod";
import { useProfitChart } from "./hooks/useProfitChart";
import { useSummaryCards } from "./hooks/useSummaryCards";
import { useDashboardService } from "./ports/dashboard.service";

type DashboardViewModelProps = {
    accountId: string;
    search: DashboardSearch;
    onSearchChange: (search: DashboardSearch) => void;
};

export function useDashboardViewModel({ accountId, search, onSearchChange }: DashboardViewModelProps) {
    const service = useDashboardService();
    const currency = useCurrencyPreferenceStore((state) => state.currency);
    const period = useDashboardPeriod(search, onSearchChange);
    const { creditedTrades, cards } = useSummaryCards(service, accountId, period.request, currency);
    return {
        period,
        cards,
        profit: useProfitChart({
            service,
            accountId,
            request: period.request,
            currency,
            summary: { status: cards.status, creditedTrades },
        }),
        forecast: useCapitalForecast({
            service,
            accountId,
            request: period.request,
            months: search.months,
            currency,
            onMonthsChange: (months: ForecastMonths) => onSearchChange({ ...search, months }),
        }),
    };
}

export type DashboardViewModel = ReturnType<typeof useDashboardViewModel>;
