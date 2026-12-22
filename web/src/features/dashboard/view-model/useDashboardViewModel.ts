import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import type { DashboardSearch } from "../model/dashboard-search";
import type { ForecastMonths } from "../model/forecast-months";
import { formatPeriodRange } from "../model/format-period-range";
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
    const summary = useSummaryCards(service, accountId, period.request, currency);
    return {
        period: { ...period, rangeText: formatPeriodRange(summary.requestedPeriod ?? period.range, period.now) },
        cards: summary.cards,
        profit: useProfitChart({
            service,
            accountId,
            request: period.request,
            currency,
            summary: {
                status: summary.cards.status,
                creditedTrades: summary.creditedTrades,
                isPlaceholder: summary.isPlaceholder,
            },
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
