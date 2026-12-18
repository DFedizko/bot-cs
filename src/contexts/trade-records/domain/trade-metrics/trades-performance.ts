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

type TimedTrade = { costCents: number; cycleTimeMs: number };

export class TradesPerformance {
    private static readonly START = 0;

    private constructor(
        private readonly creditedTrades: number,
        private readonly costed: readonly CostedTrade[],
    ) {}

    static of(trades: readonly CreditedTrade[]): TradesPerformance {
        return new TradesPerformance(
            trades.length,
            trades.filter((trade): trade is CostedTrade => TradesPerformance.isCosted(trade)),
        );
    }

    hasKnownCost(): boolean {
        return this.costed.length > 0;
    }

    dailyReturn(): CycleReturn | undefined {
        const overallReturn = this.overallReturn();
        const cycleTime = this.averageCycleTime();
        if (!overallReturn || !cycleTime || cycleTime.toMilliseconds() === 0) return undefined;
        return CycleReturn.of(overallReturn, cycleTime);
    }

    toPrimitives(): TradesPerformancePrimitives {
        return {
            creditedTrades: this.creditedTrades,
            tradesWithoutCost: this.creditedTrades - this.costed.length,
            totalProfitCents: this.totalProfitCents(),
            averageReturnBps: this.overallReturn()?.toBasisPoints() ?? null,
            averageCycleTimeMs: this.averageCycleTime()?.toMilliseconds() ?? null,
            averageDailyReturnPpm: this.dailyReturn()?.toDailyPartsPerMillion() ?? null,
        };
    }

    private static isCosted({ costCents, profitCents }: CreditedTrade): boolean {
        return costCents !== null && profitCents !== null;
    }

    private totalProfitCents(): number {
        return this.costed.reduce((total, { profitCents }) => total + profitCents, TradesPerformance.START);
    }

    private overallReturn(): Return | undefined {
        const costCents = this.totalCostOf(this.costed);
        if (costCents === TradesPerformance.START) return undefined;
        const revenueCents = costCents + this.totalProfitCents();
        return Return.of(Profit.of({ costCents, revenueCents, final: true }), costCents);
    }

    private averageCycleTime(): CycleTime | undefined {
        const timed = this.costed.filter((trade): trade is TimedTrade => trade.cycleTimeMs !== null);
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
