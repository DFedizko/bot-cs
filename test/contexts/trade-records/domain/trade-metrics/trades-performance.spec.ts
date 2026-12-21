import {
    TradesPerformance,
    type CreditedTrade,
} from "@/contexts/trade-records/domain/trade-metrics/trades-performance";

const DAY_MS = 86_400_000;

const trade = (overrides: Partial<CreditedTrade> = {}): CreditedTrade => ({
    costCents: 1000,
    profitCents: 100,
    cycleTimeMs: 10 * DAY_MS,
    ...overrides,
});

const UNKNOWN_COST = trade({ costCents: null, profitCents: null });

describe("TradesPerformance", () => {
    it("Should count every credited trade, with or without a cost", () => {
        const performance = TradesPerformance.of([trade(), UNKNOWN_COST]);

        expect(performance.toPrimitives()).toMatchObject({ creditedTrades: 2, tradesWithoutCost: 1 });
    });

    it("Should add up the profit of the trades with a known cost", () => {
        const performance = TradesPerformance.of([
            trade({ profitCents: 150 }),
            trade({ profitCents: -50 }),
            UNKNOWN_COST,
        ]);

        expect(performance.toPrimitives().totalProfitCents).toBe(100);
    });

    it("Should give the overall return, total profit over total cost, not a mean of the returns", () => {
        const performance = TradesPerformance.of([
            trade({ costCents: 1000, profitCents: 500 }),
            trade({ costCents: 9000, profitCents: 0 }),
        ]);

        expect(performance.toPrimitives().averageReturnBps).toBe(500);
    });

    it("Should weight the cycle time by the cost of each trade", () => {
        const performance = TradesPerformance.of([
            trade({ costCents: 3000, cycleTimeMs: 2 * DAY_MS }),
            trade({ costCents: 1000, cycleTimeMs: 10 * DAY_MS }),
        ]);

        expect(performance.toPrimitives().averageCycleTimeMs).toBe(4 * DAY_MS);
    });

    it("Should leave a trade without a cycle time out of the average cycle time", () => {
        const performance = TradesPerformance.of([trade({ cycleTimeMs: 5 * DAY_MS }), trade({ cycleTimeMs: null })]);

        expect(performance.toPrimitives().averageCycleTimeMs).toBe(5 * DAY_MS);
    });

    it("Should derive the daily return from the overall return and the average cycle time", () => {
        const performance = TradesPerformance.of([trade({ costCents: 100, profitCents: 21, cycleTimeMs: 2 * DAY_MS })]);

        expect(performance.toPrimitives().averageDailyReturnPpm).toBe(100_000);
    });

    it("Should derive the daily return only from the trades with a cycle time", () => {
        const performance = TradesPerformance.of([
            trade({ costCents: 100, profitCents: 21, cycleTimeMs: 2 * DAY_MS }),
            trade({ costCents: 100, profitCents: 100, cycleTimeMs: null }),
        ]);

        expect(performance.toPrimitives().averageDailyReturnPpm).toBe(100_000);
    });

    it("Should have no averages when no trade has a known cost", () => {
        const performance = TradesPerformance.of([UNKNOWN_COST]);

        expect(performance.toPrimitives()).toEqual({
            creditedTrades: 1,
            tradesWithoutCost: 1,
            totalProfitCents: 0,
            averageReturnBps: null,
            averageCycleTimeMs: null,
            averageDailyReturnPpm: null,
        });
    });

    it("Should have no return when the known costs add up to nothing", () => {
        const performance = TradesPerformance.of([trade({ costCents: 0, profitCents: 50 })]);

        expect(performance.toPrimitives().averageReturnBps).toBeNull();
    });

    it("Should have no daily return when the trades took no time", () => {
        const performance = TradesPerformance.of([trade({ cycleTimeMs: 0 })]);

        expect(performance.dailyReturn()).toBeUndefined();
    });

    it("Should tell whether any trade has a known cost", () => {
        expect([
            TradesPerformance.of([UNKNOWN_COST]).hasKnownCost(),
            TradesPerformance.of([trade()]).hasKnownCost(),
        ]).toEqual([false, true]);
    });

    it("Should equal another performance of the same trades", () => {
        expect(
            TradesPerformance.of([trade(), UNKNOWN_COST]).equals(TradesPerformance.of([trade(), UNKNOWN_COST])),
        ).toBe(true);
    });

    it("Should differ from a performance of other trades", () => {
        expect(TradesPerformance.of([trade()]).equals(TradesPerformance.of([trade({ profitCents: 1 })]))).toBe(false);
    });

    it("Should be immutable", () => {
        expect(Object.isFrozen(TradesPerformance.of([trade()]))).toBe(true);
    });
});
