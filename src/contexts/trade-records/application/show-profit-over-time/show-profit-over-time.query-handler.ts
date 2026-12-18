import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { TradesPerformanceDao } from "../trades-performance.dao";
import { ProfitTimeline } from "./profit-timeline";
import { ShowProfitOverTimeQuery } from "./show-profit-over-time.query";
import type { ShowProfitOverTimeResponse } from "./show-profit-over-time.response";

export class ShowProfitOverTimeQueryHandler implements QueryHandler<
    ShowProfitOverTimeQuery,
    ShowProfitOverTimeResponse
> {
    constructor(private readonly dao: TradesPerformanceDao) {}

    subscribedTo(): string {
        return ShowProfitOverTimeQuery.QUERY_NAME;
    }

    async handle({ accountId, from, to, timeZone }: ShowProfitOverTimeQuery): Promise<ShowProfitOverTimeResponse> {
        const credited = await this.dao.listCredited(accountId, { from, to });
        return ProfitTimeline.of({ from, to, timeZone }, credited);
    }
}
