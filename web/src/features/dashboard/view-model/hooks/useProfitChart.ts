import type { Currency } from "@/shared/model/currency/currency";
import { BUCKET_SIZE_LABELS } from "../../model/bucket-size-labels";
import { findZeroOffset } from "../../model/find-zero-offset";
import type { PeriodRequest } from "../../model/period-request";
import type { SectionStatus } from "../../model/section-status";
import { toProfitPoints } from "../../model/to-profit-points";
import { toLineTone } from "../../model/to-line-tone";
import { toProfitStatus } from "../../model/to-profit-status";
import type { DashboardService } from "../ports/dashboard.service";
import { useProfitOverTimeQuery } from "../queries/useProfitOverTimeQuery";

const DEFAULT_BUCKET = "day";

type ProfitChartOptions = {
    service: DashboardService;
    accountId: string;
    request: PeriodRequest;
    currency: Currency;
    summary: { status: SectionStatus; creditedTrades: number | undefined; isPlaceholder: boolean };
};

export function useProfitChart({ service, accountId, request, currency, summary }: ProfitChartOptions) {
    const { data, isPending, isError, isPlaceholderData, refetch } = useProfitOverTimeQuery(
        service,
        accountId,
        request,
        currency,
    );
    const points = data ? toProfitPoints(data) : [];
    const values = points.map(({ value }) => value);
    return {
        status: toProfitStatus({
            profit: { isPending, isError },
            summary: summary.status,
            creditedTrades: summary.creditedTrades,
            isPlaceholder: isPlaceholderData || summary.isPlaceholder,
        }),
        points,
        bucketLabel: BUCKET_SIZE_LABELS[data?.bucketSize ?? DEFAULT_BUCKET],
        zeroOffset: findZeroOffset(values),
        lineTone: toLineTone(values),
        currency: data?.currency ?? currency,
        retry: () => void refetch(),
    };
}

export type ProfitChartViewModel = ReturnType<typeof useProfitChart>;
