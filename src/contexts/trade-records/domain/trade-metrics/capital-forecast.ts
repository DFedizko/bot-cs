import { ValueObject } from "@/packages/building-blocks/value-object";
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

type ForecastProps = {
    startingCapitalCents: number;
    months: number;
    monthlyGrowth: number | null;
    gap: ForecastGap | null;
};

type CapitalForecastProps = {
    startingCapitalCents: number;
    performance: TradesPerformance;
    months: number;
};

export class CapitalForecast extends ValueObject<ForecastProps> {
    static readonly MONTH_DAYS = 365 / 12;
    private static readonly PARTS_PER_MILLION = 1_000_000;
    private static readonly WHOLE = 1;

    private constructor(props: ForecastProps) {
        super(props);
    }

    static of({ startingCapitalCents, performance, months }: CapitalForecastProps): CapitalForecast {
        const dailyReturn = performance.dailyReturn();
        if (!dailyReturn) {
            const gap = CapitalForecast.gapOf(performance);
            return new CapitalForecast({ startingCapitalCents, months, monthlyGrowth: null, gap });
        }
        const monthlyGrowth = CapitalForecast.monthlyOf(dailyReturn);
        return new CapitalForecast({ startingCapitalCents, months, monthlyGrowth, gap: null });
    }

    toPrimitives(): CapitalForecastPrimitives {
        return {
            startingCapitalCents: this.value.startingCapitalCents,
            monthlyGrowthPpm: this.monthlyGrowthPpm(),
            bars: this.bars(),
            gap: this.value.gap,
        };
    }

    private static gapOf(performance: TradesPerformance): ForecastGap {
        return performance.hasKnownCost() ? ForecastGap.UNKNOWN_CYCLE_TIME : ForecastGap.NO_CREDITED_TRADE_WITH_COST;
    }

    private static monthlyOf(dailyReturn: CycleReturn): number {
        return dailyReturn.growthOver(CapitalForecast.MONTH_DAYS);
    }

    private monthlyGrowthPpm(): number | null {
        const { monthlyGrowth } = this.value;
        if (monthlyGrowth === null) return null;
        return Math.round(monthlyGrowth * CapitalForecast.PARTS_PER_MILLION);
    }

    private bars(): ForecastBar[] {
        const { monthlyGrowth, months } = this.value;
        if (monthlyGrowth === null) return [];
        return Array.from({ length: months }, (_, index) => this.barAt(index + 1, monthlyGrowth));
    }

    private barAt(monthsAhead: number, monthlyGrowth: number): ForecastBar {
        const { startingCapitalCents } = this.value;
        const growth = (CapitalForecast.WHOLE + monthlyGrowth) ** monthsAhead;
        const capitalCents = Math.round(startingCapitalCents * growth);
        return { monthsAhead, capitalCents, profitCents: capitalCents - startingCapitalCents };
    }
}
