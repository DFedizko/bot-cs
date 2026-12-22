import { HttpError } from "@/shared/lib/http/http-error";
import type { Currency } from "@/shared/model/currency/currency";
import { formatMoney } from "@/shared/model/currency/format-money";
import { FORECAST_GAP_REASONS } from "../../model/forecast-gap-reasons";
import { FORECAST_MONTH_OPTIONS } from "../../model/forecast-month-options";
import type { ForecastMonths } from "../../model/forecast-months";
import type { PeriodRequest } from "../../model/period-request";
import { readForecastMonths } from "../../model/read-forecast-months";
import { toMajorUnits } from "../../model/to-major-units";
import { toForecastBars } from "../../model/to-forecast-bars";
import { toGrowthFigure } from "../../model/to-growth-figure";
import { toForecastStatus } from "../../model/to-forecast-status";
import type { DashboardService } from "../ports/dashboard.service";
import { useCapitalForecastQuery } from "../queries/useCapitalForecastQuery";

const UNKNOWN_STATUS = 0;

type ForecastOptions = {
    service: DashboardService;
    accountId: string;
    request: PeriodRequest;
    months: ForecastMonths;
    currency: Currency;
    onMonthsChange: (months: ForecastMonths) => void;
};

const statusOf = (error: Error | null) => {
    if (!error) return null;
    return error instanceof HttpError ? (error.status ?? UNKNOWN_STATUS) : UNKNOWN_STATUS;
};

export function useCapitalForecast({ service, accountId, request, months, currency, onMonthsChange }: ForecastOptions) {
    const { data, isPending, isPlaceholderData, error, refetch } = useCapitalForecastQuery(
        service,
        accountId,
        request,
        months,
        currency,
    );
    return {
        status: toForecastStatus({
            isPending,
            errorStatus: statusOf(error),
            forecast: data,
            isPlaceholder: isPlaceholderData,
        }),
        bars: data ? toForecastBars(data) : [],
        startingCapital: data ? formatMoney(data.startingCapitalCents, data.currency) : null,
        growth: toGrowthFigure(data?.monthlyGrowthPpm ?? null),
        gapReason: data?.gap ? FORECAST_GAP_REASONS[data.gap] : null,
        startingValue: data ? toMajorUnits(data.startingCapitalCents, data.currency) : null,
        months: String(months),
        monthOptions: FORECAST_MONTH_OPTIONS,
        selectMonths: (value: string) => onMonthsChange(readForecastMonths(value)),
        currency: data?.currency ?? currency,
        retry: () => void refetch(),
    };
}

export type CapitalForecastViewModel = ReturnType<typeof useCapitalForecast>;
