import type { TradesPeriod } from "../trades-period";
import { LocalCalendar } from "../local-calendar";
import { TimeBucket } from "../time-bucket";
import type { ShowProfitOverTimeResponse } from "./show-profit-over-time.response";

export type CreditedProfit = {
    creditedAt: number;
    profitCents: number | null;
};

type KnownProfit = { creditedAt: number; profitCents: number };

export class ProfitTimeline {
    private static readonly NO_PROFIT = 0;

    static of({ from, to, timeZone }: TradesPeriod, profits: readonly CreditedProfit[]): ShowProfitOverTimeResponse {
        const calendar = new LocalCalendar(timeZone);
        const bucket = TimeBucket.forPeriod(from, to);
        const totals = ProfitTimeline.totalsByLabel(profits, (instant) => bucket.labelOf(calendar.timeOf(instant)));
        const labels = bucket.labelsBetween(calendar.timeOf(from), calendar.timeOf(to));
        return {
            bucketSize: bucket.getSize(),
            timeZone,
            buckets: labels.map((label) => ({
                bucket: label,
                profitCents: totals.get(label) ?? ProfitTimeline.NO_PROFIT,
            })),
        };
    }

    private static totalsByLabel(
        profits: readonly CreditedProfit[],
        labelOf: (instant: number) => string,
    ): ReadonlyMap<string, number> {
        return profits
            .filter((profit): profit is KnownProfit => profit.profitCents !== null)
            .reduce((totals, { creditedAt, profitCents }) => {
                const label = labelOf(creditedAt);
                return totals.set(label, (totals.get(label) ?? ProfitTimeline.NO_PROFIT) + profitCents);
            }, new Map<string, number>());
    }
}
