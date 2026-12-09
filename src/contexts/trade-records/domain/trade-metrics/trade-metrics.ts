import type { TradeRecordState } from "../trade-record/trade-record-state";
import { TradeRecordStatus } from "../trade-record/trade-record-status";
import { CycleReturn } from "./cycle-return";
import { CycleTime } from "./cycle-time";
import { Profit } from "./profit";
import { Return } from "./return";

export type TradeMetricsPrimitives = {
    profitCents: number | null;
    profitIsFinal: boolean | null;
    returnBps: number | null;
    cycleTimeMs: number | null;
    dailyReturnPpm: number | null;
    annualizedReturnPpm: number | null;
    tradeLockMs: number | null;
    listedToSoldMs: number | null;
    reversalWindowMs: number | null;
};

type Moment = number | null;

export class TradeMetrics {
    private static readonly WITHOUT_OUTCOME: readonly TradeRecordStatus[] = [
        TradeRecordStatus.CANCELLED,
        TradeRecordStatus.DISPUTED,
        TradeRecordStatus.REVERSED,
    ];

    static of(state: TradeRecordState): TradeMetricsPrimitives {
        const profit = TradeMetrics.profitOf(state);
        const tradeReturn = TradeMetrics.returnOf(profit, state.purchaseCents);
        const cycleTime = TradeMetrics.cycleTimeOf(state);
        const cycleReturn = TradeMetrics.cycleReturnOf(tradeReturn, cycleTime);
        return {
            profitCents: profit?.getCents() ?? null,
            profitIsFinal: profit?.isFinal() ?? null,
            returnBps: tradeReturn?.toBasisPoints() ?? null,
            cycleTimeMs: cycleTime?.toMilliseconds() ?? null,
            dailyReturnPpm: cycleReturn?.toDailyPartsPerMillion() ?? null,
            annualizedReturnPpm: cycleReturn?.toAnnualizedPartsPerMillion() ?? null,
            ...TradeMetrics.phasesOf(state),
        };
    }

    private static profitOf(state: TradeRecordState): Profit | undefined {
        const revenueCents = state.creditedCents ?? state.saleCents;
        if (state.purchaseCents === null || revenueCents === null) return undefined;
        if (TradeMetrics.WITHOUT_OUTCOME.includes(state.status)) return undefined;
        const final = state.status === TradeRecordStatus.CREDITED;
        return Profit.of({ costCents: state.purchaseCents, revenueCents, final });
    }

    private static returnOf(profit: Profit | undefined, costCents: number | null): Return | undefined {
        if (!profit || costCents === null || costCents === 0) return undefined;
        return Return.of(profit, costCents);
    }

    private static cycleTimeOf(state: TradeRecordState): CycleTime | undefined {
        if (state.status !== TradeRecordStatus.CREDITED) return undefined;
        if (state.boughtAt === null || state.creditedAt === null) return undefined;
        return CycleTime.between(state.boughtAt, state.creditedAt);
    }

    private static cycleReturnOf(tradeReturn?: Return, cycleTime?: CycleTime): CycleReturn | undefined {
        if (!tradeReturn || !cycleTime || cycleTime.toMilliseconds() === 0) return undefined;
        return CycleReturn.of(tradeReturn, cycleTime);
    }

    private static phasesOf(
        state: TradeRecordState,
    ): Pick<TradeMetricsPrimitives, "tradeLockMs" | "listedToSoldMs" | "reversalWindowMs"> {
        return {
            tradeLockMs: TradeMetrics.durationOf(state.receivedAt, state.unlockedAt ?? state.tradeLockEndsAt),
            listedToSoldMs: TradeMetrics.durationOf(state.listedAt, state.soldAt),
            reversalWindowMs: TradeMetrics.durationOf(
                state.reversibleAt,
                state.creditedAt ?? state.reversalWindowEndsAt,
            ),
        };
    }

    private static durationOf(start: Moment, end: Moment): number | null {
        return start === null || end === null ? null : end - start;
    }
}
