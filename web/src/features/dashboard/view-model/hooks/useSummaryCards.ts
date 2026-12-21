import type { Currency } from "@/shared/model/currency/currency";
import type { PeriodRequest } from "../../model/period-request";
import { toSectionStatus } from "../../model/to-section-status";
import { toSummaryCards } from "../../model/to-summary-cards";
import type { DashboardService } from "../ports/dashboard.service";
import { useTradesSummaryQuery } from "../queries/useTradesSummaryQuery";

export function useSummaryCards(
    service: DashboardService,
    accountId: string,
    request: PeriodRequest,
    currency: Currency,
) {
    const { data, isPending, isError, isPlaceholderData, refetch } = useTradesSummaryQuery(
        service,
        accountId,
        request,
        currency,
    );
    return {
        creditedTrades: data?.summary.creditedTrades,
        requestedPeriod: data?.period,
        isPlaceholder: isPlaceholderData,
        cards: {
            status: toSectionStatus({ isPending, isError }),
            items: data ? toSummaryCards(data.summary) : [],
            retry: () => void refetch(),
        },
    };
}
