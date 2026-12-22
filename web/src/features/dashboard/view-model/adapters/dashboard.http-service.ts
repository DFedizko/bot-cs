import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import type { Currency } from "@/shared/model/currency/currency";
import type { CapitalForecast } from "../../model/capital-forecast";
import type { DashboardPeriod } from "../../model/dashboard-period";
import type { ForecastMonths } from "../../model/forecast-months";
import type { ProfitTimeline } from "../../model/profit-timeline";
import type { TradesSummary } from "../../model/trades-summary";
import type { DashboardService } from "../ports/dashboard.service";

type Routes = paths;
type BodyOf<TPath extends keyof Routes> = Routes[TPath] extends {
    get: { responses: { 200: { content: { "application/json": infer TBody } } } };
}
    ? TBody
    : never;

type SummaryBody = BodyOf<"/accounts/{accountId}/trade-records/summary">;
type ProfitBody = BodyOf<"/accounts/{accountId}/trade-records/profit-over-time">;
type ForecastBody = BodyOf<"/accounts/{accountId}/trade-records/capital-forecast">;

export class DashboardHttpService implements DashboardService {
    static readonly ROUTE = "trade-records";

    constructor(private readonly http: HttpClient) {}

    async summarize(accountId: string, period: DashboardPeriod, currency: Currency): Promise<TradesSummary> {
        const body = await this.http.get<SummaryBody>(this.pathOf(accountId, "summary"), {
            query: this.queryOf(period, currency),
        });
        return { ...body, currency: body.currency ?? currency };
    }

    async chartProfit(accountId: string, period: DashboardPeriod, currency: Currency): Promise<ProfitTimeline> {
        const body = await this.http.get<ProfitBody>(this.pathOf(accountId, "profit-over-time"), {
            query: this.queryOf(period, currency),
        });
        return { bucketSize: body.bucketSize, buckets: body.buckets, currency: body.currency ?? currency };
    }

    async forecast(
        accountId: string,
        period: DashboardPeriod,
        months: ForecastMonths,
        currency: Currency,
    ): Promise<CapitalForecast> {
        const body = await this.http.get<ForecastBody>(this.pathOf(accountId, "capital-forecast"), {
            query: { ...this.queryOf(period, currency), months },
        });
        const { startingCapitalCents, monthlyGrowthPpm, bars, gap } = body;
        return { startingCapitalCents, monthlyGrowthPpm, bars, gap, currency: body.currency ?? currency };
    }

    private pathOf(accountId: string, route: string) {
        return `/accounts/${accountId}/${DashboardHttpService.ROUTE}/${route}`;
    }

    private queryOf({ from, to, timeZone }: DashboardPeriod, currency: Currency) {
        return { from: from.toISOString(), to: to.toISOString(), timeZone, currency };
    }
}
