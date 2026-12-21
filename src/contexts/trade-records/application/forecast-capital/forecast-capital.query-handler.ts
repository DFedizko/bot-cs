import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { Clock } from "@/packages/application/clock";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { CapitalForecast, type ForecastBar } from "../../domain/trade-metrics/capital-forecast";
import { TradesPerformance } from "../../domain/trade-metrics/trades-performance";
import type { TradesPerformanceDao } from "../trades-performance.dao";
import type { CoinCentsConverter } from "../coin-cents.converter";
import { LocalCalendar } from "../local-calendar";
import { BucketSize, TimeBucket } from "../time-bucket";
import type { AccountBalanceGateway } from "./account-balance.gateway";
import { DEFAULT_FORECAST_MONTHS, ForecastCapitalQuery } from "./forecast-capital.query";
import type { ForecastCapitalResponse, ForecastMonthDto } from "./forecast-capital.response";

export class ForecastCapitalQueryHandler implements QueryHandler<ForecastCapitalQuery, ForecastCapitalResponse> {
    constructor(
        private readonly dao: TradesPerformanceDao,
        private readonly balances: AccountBalanceGateway,
        private readonly clock: Clock,
        private readonly coinCents: CoinCentsConverter,
    ) {}

    subscribedTo(): string {
        return ForecastCapitalQuery.QUERY_NAME;
    }

    async handle({
        accountId,
        from,
        to,
        timeZone,
        months = DEFAULT_FORECAST_MONTHS,
        currency,
    }: ForecastCapitalQuery): Promise<ForecastCapitalResponse> {
        const [freeBalanceCents, open, credited] = await Promise.all([
            this.balances.freeBalanceOf(accountId),
            this.dao.sumOpenTrades(accountId),
            this.dao.listCredited(accountId, { from, to }),
        ]);
        const performance = TradesPerformance.of(credited);
        const startingCapitalCents = freeBalanceCents + open.costCents;
        const forecast = CapitalForecast.of({ startingCapitalCents, performance, months }).toPrimitives();
        const capital = {
            freeBalanceCents,
            openTradesCostCents: open.costCents,
            startingCapitalCents,
            dailyReturnPpm: performance.toPrimitives().averageDailyReturnPpm,
            monthlyGrowthPpm: forecast.monthlyGrowthPpm,
            bars: this.namedMonths(forecast.bars, timeZone),
            gap: forecast.gap,
        };
        return currency ? this.showIn(capital, currency) : capital;
    }

    private namedMonths(bars: ForecastBar[], timeZone: string): ForecastMonthDto[] {
        const now = new LocalCalendar(timeZone).timeOf(this.clock.now());
        const months = new TimeBucket(BucketSize.MONTH);
        return bars.map((bar) => ({ month: months.labelOf({ ...now, month: now.month + bar.monthsAhead }), ...bar }));
    }

    private showIn(capital: ForecastCapitalResponse, currency: UserCurrency): ForecastCapitalResponse {
        const convert = (coinCents: number) => this.coinCents.showIn(coinCents, currency);
        return {
            ...capital,
            freeBalanceCents: convert(capital.freeBalanceCents),
            openTradesCostCents: convert(capital.openTradesCostCents),
            startingCapitalCents: convert(capital.startingCapitalCents),
            bars: capital.bars.map((bar) => ({
                ...bar,
                capitalCents: convert(bar.capitalCents),
                profitCents: convert(bar.profitCents),
            })),
            currency,
        };
    }
}
