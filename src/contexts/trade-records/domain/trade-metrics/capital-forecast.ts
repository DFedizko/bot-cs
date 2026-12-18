import type { CycleReturn } from "./cycle-return";
import type { TradesPerformance } from "./trades-performance";

export enum ForecastGap {
    NO_CREDITED_TRADE_WITH_COST = "no_credited_trade_with_cost",
    UNKNOWN_CYCLE_TIME = "unknown_cycle_time",
}

export type ForecastBar = {
    monthsAhead: number;
    capitalCents: number;
    profitCents: number;
};

export type CapitalForecastPrimitives = {
    startingCapitalCents: number;
    monthlyGrowthPpm: number | null;
    bars: ForecastBar[];
    gap: ForecastGap | null;
};

type CapitalForecastProps = {
    startingCapitalCents: number;
    performance: TradesPerformance;
    months: number;
};

export class CapitalForecast {
    static readonly MONTH_DAYS = 365 / 12;
    private static readonly PARTS_PER_MILLION = 1_000_000;
    private static readonly WHOLE = 1;

    private constructor(
        private readonly startingCapitalCents: number,
        private readonly months: number,
        private readonly monthlyGrowth: number | undefined,
        private readonly gap: ForecastGap | null,
    ) {}

    static of({ startingCapitalCents, performance, months }: CapitalForecastProps): CapitalForecast {
        const dailyReturn = performance.dailyReturn();
        if (!dailyReturn) {
            return new CapitalForecast(startingCapitalCents, months, undefined, CapitalForecast.gapOf(performance));
        }
        return new CapitalForecast(startingCapitalCents, months, CapitalForecast.monthlyOf(dailyReturn), null);
    }

    toPrimitives(): CapitalForecastPrimitives {
        return {
            startingCapitalCents: this.startingCapitalCents,
            monthlyGrowthPpm: this.monthlyGrowthPpm(),
            bars: this.bars(),
            gap: this.gap,
        };
    }

    private static gapOf(performance: TradesPerformance): ForecastGap {
        return performance.hasKnownCost() ? ForecastGap.UNKNOWN_CYCLE_TIME : ForecastGap.NO_CREDITED_TRADE_WITH_COST;
    }

    private static monthlyOf(dailyReturn: CycleReturn): number {
        return dailyReturn.growthOver(CapitalForecast.MONTH_DAYS);
    }

    private monthlyGrowthPpm(): number | null {
        if (this.monthlyGrowth === undefined) return null;
        return Math.round(this.monthlyGrowth * CapitalForecast.PARTS_PER_MILLION);
    }

    private bars(): ForecastBar[] {
        const monthlyGrowth = this.monthlyGrowth;
        if (monthlyGrowth === undefined) return [];
        return Array.from({ length: this.months }, (_, index) => this.barAt(index + 1, monthlyGrowth));
    }

    private barAt(monthsAhead: number, monthlyGrowth: number): ForecastBar {
        const growth = (CapitalForecast.WHOLE + monthlyGrowth) ** monthsAhead;
        const capitalCents = Math.round(this.startingCapitalCents * growth);
        return { monthsAhead, capitalCents, profitCents: capitalCents - this.startingCapitalCents };
    }
}
