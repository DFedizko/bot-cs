import { ValueObject } from "@/packages/building-blocks/value-object";
import { CycleReturn } from "./cycle-return";
import { CycleTime } from "./cycle-time";
import { Profit } from "./profit";
import { Return } from "./return";

export type CreditedTrade = {
    costCents: number | null;
    profitCents: number | null;
    cycleTimeMs: number | null;
};

export type TradesPerformancePrimitives = {
    creditedTrades: number;
    tradesWithoutCost: number;
    totalProfitCents: number;
    averageReturnBps: number | null;
    averageCycleTimeMs: number | null;
    averageDailyReturnPpm: number | null;
};

type CostedTrade = { costCents: number; profitCents: number; cycleTimeMs: number | null };

type TimedTrade = CostedTrade & { cycleTimeMs: number };

type PerformanceProps = { creditedTrades: number; costed: readonly CostedTrade[] };

export class TradesPerformance extends ValueObject<PerformanceProps> {
    private static readonly START = 0;

    private constructor(props: PerformanceProps) {
        super(props);
    }

    static of(trades: readonly CreditedTrade[]): TradesPerformance {
        return new TradesPerformance({
            creditedTrades: trades.length,
            costed: trades.filter((trade): trade is CostedTrade => TradesPerformance.isCosted(trade)),
        });
    }

    hasKnownCost(): boolean {
        return this.value.costed.length > 0;
    }

    dailyReturn(): CycleReturn | undefined {
        const timedReturn = this.returnOf(this.timedTrades());
        const cycleTime = this.averageCycleTime();
        if (!timedReturn || !cycleTime || cycleTime.toMilliseconds() === 0) return undefined;
        return CycleReturn.of(timedReturn, cycleTime);
    }

    toPrimitives(): TradesPerformancePrimitives {
        return {
            creditedTrades: this.value.creditedTrades,
            tradesWithoutCost: this.value.creditedTrades - this.value.costed.length,
            totalProfitCents: this.profitOf(this.value.costed),
            averageReturnBps: this.returnOf(this.value.costed)?.toBasisPoints() ?? null,
            averageCycleTimeMs: this.averageCycleTime()?.toMilliseconds() ?? null,
            averageDailyReturnPpm: this.dailyReturn()?.toDailyPartsPerMillion() ?? null,
        };
    }

    private static isCosted({ costCents, profitCents }: CreditedTrade): boolean {
        return costCents !== null && profitCents !== null;
    }

    private profitOf(trades: readonly CostedTrade[]): number {
        return trades.reduce((total, { profitCents }) => total + profitCents, TradesPerformance.START);
    }

    private returnOf(trades: readonly CostedTrade[]): Return | undefined {
        const costCents = this.totalCostOf(trades);
        if (costCents === TradesPerformance.START) return undefined;
        const revenueCents = costCents + this.profitOf(trades);
        return Return.of(Profit.of({ costCents, revenueCents, final: true }), costCents);
    }

    private timedTrades(): TimedTrade[] {
        return this.value.costed.filter((trade): trade is TimedTrade => trade.cycleTimeMs !== null);
    }

    private averageCycleTime(): CycleTime | undefined {
        const timed = this.timedTrades();
        const weights = this.totalCostOf(timed);
        if (weights === TradesPerformance.START) return undefined;
        const weighted = timed.reduce(
            (total, { costCents, cycleTimeMs }) => total + costCents * cycleTimeMs,
            TradesPerformance.START,
        );
        return CycleTime.between(TradesPerformance.START, Math.round(weighted / weights));
    }

    private totalCostOf(trades: readonly { costCents: number }[]): number {
        return trades.reduce((total, { costCents }) => total + costCents, TradesPerformance.START);
    }
}
