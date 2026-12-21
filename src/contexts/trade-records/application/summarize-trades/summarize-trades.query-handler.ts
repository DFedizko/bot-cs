import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { TradesPerformance } from "../../domain/trade-metrics/trades-performance";
import type { TradesPerformanceDao } from "../trades-performance.dao";
import { SummarizeTradesQuery } from "./summarize-trades.query";
import type { SummarizeTradesResponse } from "./summarize-trades.response";

export class SummarizeTradesQueryHandler implements QueryHandler<SummarizeTradesQuery, SummarizeTradesResponse> {
    constructor(private readonly dao: TradesPerformanceDao) {}

    subscribedTo(): string {
        return SummarizeTradesQuery.QUERY_NAME;
    }

    async handle({ accountId, from, to }: SummarizeTradesQuery): Promise<SummarizeTradesResponse> {
        const [credited, open] = await Promise.all([
            this.dao.listCredited(accountId, { from, to }),
            this.dao.sumOpenTrades(accountId),
        ]);
        return {
            ...TradesPerformance.of(credited).toPrimitives(),
            openTradesCostCents: open.costCents,
            openTradesWithoutCost: open.withoutCost,
        };
    }
}
