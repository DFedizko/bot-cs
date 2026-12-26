import { describe, expect, it } from "bun:test";
import { createMockTradeRecord } from "@/shared/adapters/mock-bot-api/create-mock-trade-record";
import { summarizeMockTrades } from "@/shared/adapters/mock-bot-api/summarize-mock-trades";
import { creditedMockTradeBuilder } from "./__builders__/credited-mock-trade.builder";

const DECEMBER = {
    accountId: "9000003",
    timeZone: "UTC",
    from: Date.parse("2026-12-01T03:00:00.000Z"),
    to: Date.parse("2026-12-21T18:30:00.000Z"),
};
const RECORDS = [
    creditedMockTradeBuilder(),
    creditedMockTradeBuilder({ profitCents: -100, returnBps: -200, cycleTimeMs: null, dailyReturnPpm: -1_000 }),
    creditedMockTradeBuilder({ creditedAt: "2026-11-20T12:00:00.000Z" }),
    createMockTradeRecord({ id: "open", marketHashName: "AK-47 | Redline (Field-Tested)", purchaseCents: 700 }),
    createMockTradeRecord({ id: "open-no-cost", marketHashName: "AK-47 | Redline (Field-Tested)" }),
];

describe("summarizeMockTrades", () => {
    it("Should sum and average the trades credited in the period, and the open ones", () => {
        expect(summarizeMockTrades(RECORDS, DECEMBER)).toEqual({
            creditedTrades: 2,
            tradesWithoutCost: 0,
            totalProfitCents: 400,
            averageReturnBps: 400,
            averageCycleTimeMs: 864_000_000,
            averageDailyReturnPpm: 4_288,
            openTradesCostCents: 700,
            openTradesWithoutCost: 1,
        });
    });
});
