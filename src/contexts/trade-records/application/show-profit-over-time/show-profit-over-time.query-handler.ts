import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { TradesPerformanceDao } from "../trades-performance.dao";
import type { CoinCentsConverter } from "../coin-cents.converter";
import { ProfitTimeline } from "./profit-timeline";
import { ShowProfitOverTimeQuery } from "./show-profit-over-time.query";
import type { ShowProfitOverTimeResponse } from "./show-profit-over-time.response";

export class ShowProfitOverTimeQueryHandler implements QueryHandler<
    ShowProfitOverTimeQuery,
    ShowProfitOverTimeResponse
> {
    constructor(
        private readonly dao: TradesPerformanceDao,
        private readonly coinCents: CoinCentsConverter,
    ) {}

    subscribedTo(): string {
        return ShowProfitOverTimeQuery.QUERY_NAME;
    }

    async handle({
        accountId,
        from,
        to,
        timeZone,
        currency,
    }: ShowProfitOverTimeQuery): Promise<ShowProfitOverTimeResponse> {
        const credited = await this.dao.listCredited(accountId, { from, to });
        const timeline = ProfitTimeline.of({ from, to, timeZone }, credited);
        return currency ? this.showIn(timeline, currency) : timeline;
    }

    private showIn(timeline: ShowProfitOverTimeResponse, currency: UserCurrency): ShowProfitOverTimeResponse {
        const buckets = timeline.buckets.map(({ bucket, profitCents }) => ({
            bucket,
            profitCents: this.coinCents.showIn(profitCents, currency),
        }));
        return { ...timeline, buckets, currency };
    }
}
