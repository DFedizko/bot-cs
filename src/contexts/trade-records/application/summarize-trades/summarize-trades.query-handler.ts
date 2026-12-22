import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { TradesPerformance } from "../../domain/trade-metrics/trades-performance";
import type { TradesPerformanceDao } from "../trades-performance.dao";
import type { CoinCentsConverter } from "../coin-cents.converter";
import { SummarizeTradesQuery } from "./summarize-trades.query";
import type { SummarizeTradesResponse } from "./summarize-trades.response";

export class SummarizeTradesQueryHandler implements QueryHandler<SummarizeTradesQuery, SummarizeTradesResponse> {
    constructor(
        private readonly dao: TradesPerformanceDao,
        private readonly coinCents: CoinCentsConverter,
    ) {}

    subscribedTo(): string {
        return SummarizeTradesQuery.QUERY_NAME;
    }

    async handle({ accountId, from, to, currency }: SummarizeTradesQuery): Promise<SummarizeTradesResponse> {
        const [credited, open] = await Promise.all([
            this.dao.listCredited(accountId, { from, to }),
            this.dao.sumOpenTrades(accountId),
        ]);
        const summary = {
            ...TradesPerformance.of(credited).toPrimitives(),
            openTradesCostCents: open.costCents,
            openTradesWithoutCost: open.withoutCost,
        };
        return currency ? this.showIn(summary, currency) : summary;
    }

    private showIn(summary: SummarizeTradesResponse, currency: UserCurrency): SummarizeTradesResponse {
        return {
            ...summary,
            totalProfitCents: this.coinCents.showIn(summary.totalProfitCents, currency),
            openTradesCostCents: this.coinCents.showIn(summary.openTradesCostCents, currency),
            currency,
        };
    }
}
