import type { Currency } from "@/shared/model/currency/currency";
import type { DashboardPeriod } from "../../model/dashboard-period";
import { toSectionStatus } from "../../model/to-section-status";
import { toSummaryCards } from "../../model/to-summary-cards";
import type { DashboardService } from "../ports/dashboard.service";
import { useTradesSummaryQuery } from "../queries/useTradesSummaryQuery";

export function useSummaryCards(
    service: DashboardService,
    accountId: string,
    period: DashboardPeriod,
    currency: Currency,
) {
    const { data, isPending, isError, refetch } = useTradesSummaryQuery(service, accountId, period, currency);
    return {
        creditedTrades: data?.creditedTrades,
        cards: {
            status: toSectionStatus({ isPending, isError }),
            items: data ? toSummaryCards(data) : [],
            retry: () => void refetch(),
        },
    };
}
