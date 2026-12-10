import { TradeMetrics } from "@/contexts/trade-records/domain/trade-metrics/trade-metrics";
import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import type { TradeRecordEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record.event";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import {
    BOUGHT_AT,
    CREDITED_AT,
    fact,
    given,
    HISTORY,
    LISTED_AT,
    opened,
    RECEIVED_AT,
    REVERSIBLE_AT,
    SOLD_AT,
    UNLOCKED_AT,
} from "../trade-record/__builders__/trade-record-history.builder";

const DAILY_RETURN_PPM = 9827;
const ANNUALIZED_RETURN_PPM = 34_496_367;
const COST_CENTS = 1000;

const metricsOf = (history: TradeRecordEvent[]) => TradeMetrics.of(given(history).toPrimitives());
const unknownCost = (history: TradeRecordEvent[]) => [
    opened({ origin: TradeRecordOrigin.UNKNOWN, purchaseCents: null }),
    ...history.slice(1),
];

describe("TradeMetrics", () => {
    describe("Given a full cycle from bought to credited", () => {
        it("Should give the final profit of the credited coins over the cost", () => {
            expect(metricsOf(HISTORY.credited())).toMatchObject({ profitCents: 150, profitIsFinal: true });
        });

        it("Should give the return in basis points", () => {
            expect(metricsOf(HISTORY.credited()).returnBps).toBe(1500);
        });

        it("Should give the cycle time from bought to credited", () => {
            expect(metricsOf(HISTORY.credited()).cycleTimeMs).toBe(CREDITED_AT - BOUGHT_AT);
        });

        it("Should give the daily and annualized compounded returns", () => {
            expect(metricsOf(HISTORY.credited())).toMatchObject({
                dailyReturnPpm: DAILY_RETURN_PPM,
                annualizedReturnPpm: ANNUALIZED_RETURN_PPM,
            });
        });

        it("Should give the time spent in each phase", () => {
            expect(metricsOf(HISTORY.credited())).toMatchObject({
                tradeLockMs: UNLOCKED_AT - RECEIVED_AT,
                listedToSoldMs: SOLD_AT - LISTED_AT,
                reversalWindowMs: CREDITED_AT - REVERSIBLE_AT,
            });
        });
    });

    describe("Given a sold trade not credited yet", () => {
        it("Should give a profit from the sale price that is not final", () => {
            expect(metricsOf(HISTORY.sold())).toMatchObject({ profitCents: 200, profitIsFinal: false });
        });

        it("Should give no cycle time and no daily return", () => {
            expect(metricsOf(HISTORY.sold())).toMatchObject({ cycleTimeMs: null, dailyReturnPpm: null });
        });
    });

    describe("Given a trade whose cost is unknown", () => {
        it("Should give neither profit nor return", () => {
            expect(metricsOf(unknownCost(HISTORY.credited()))).toMatchObject({ profitCents: null, returnBps: null });
        });

        it("Should give them once the cost is set", () => {
            const record = given(unknownCost(HISTORY.credited()));
            record.setCost(fact("cost"), COST_CENTS);

            expect(TradeMetrics.of(record.toPrimitives()).returnBps).toBe(1500);
        });
    });

    describe("Given a trade that was reversed", () => {
        it("Should give no return", () => {
            const record = given(HISTORY.reversible());
            record.reverse(fact("reversed"));

            expect(TradeMetrics.of(record.toPrimitives())).toMatchObject({ profitCents: null, returnBps: null });
        });
    });

    describe("Given a trade still on its way", () => {
        it("Should give no metric at all", () => {
            expect(Object.values(metricsOf(HISTORY.receiving())).every((metric) => metric === null)).toBe(true);
        });
    });

    describe("Given a discovered item with no purchase time", () => {
        it("Should give no cycle time even once credited", () => {
            const record = TradeRecord.discover(
                { accountId: 1, marketHashName: "AWP | Asiimov", wearFloat: null },
                fact("d"),
            );

            expect(TradeMetrics.of(record.toPrimitives()).cycleTimeMs).toBeNull();
        });
    });
});
