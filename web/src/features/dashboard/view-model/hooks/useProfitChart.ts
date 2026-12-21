import type { Currency } from "@/shared/model/currency/currency";
import { BUCKET_SIZE_LABELS } from "../../model/bucket-size-labels";
import type { DashboardPeriod } from "../../model/dashboard-period";
import { findZeroOffset } from "../../model/find-zero-offset";
import { toProfitPoints } from "../../model/to-profit-points";
import { toProfitStatus } from "../../model/to-profit-status";
import type { DashboardService } from "../ports/dashboard.service";
import { useProfitOverTimeQuery } from "../queries/useProfitOverTimeQuery";

const DEFAULT_BUCKET = "day";

export function useProfitChart(
    service: DashboardService,
    accountId: string,
    period: DashboardPeriod,
    currency: Currency,
    creditedTrades: number | undefined,
) {
    const { data, isPending, isError, refetch } = useProfitOverTimeQuery(service, accountId, period, currency);
    const points = data ? toProfitPoints(data) : [];
    return {
        status: toProfitStatus({ isPending, isError, creditedTrades }),
        points,
        bucketLabel: BUCKET_SIZE_LABELS[data?.bucketSize ?? DEFAULT_BUCKET],
        zeroOffset: findZeroOffset(points.map(({ value }) => value)),
        retry: () => void refetch(),
    };
}

export type ProfitChartViewModel = ReturnType<typeof useProfitChart>;
