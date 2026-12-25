import { describe, expect, it } from "bun:test";
import { chartMockProfit } from "@/shared/adapters/mock-bot-api/chart-mock-profit";
import { creditedMockTradeBuilder } from "./__builders__/credited-mock-trade.builder";

const ACCOUNT_ID = "9000003";

describe("chartMockProfit", () => {
    it("Should return every day of a short period, the empty ones as 0", () => {
        const period = {
            accountId: ACCOUNT_ID,
            timeZone: "UTC",
            from: Date.parse("2026-12-09T00:00:00.000Z"),
            to: Date.parse("2026-12-11T23:59:59.999Z"),
        };

        expect(chartMockProfit([creditedMockTradeBuilder()], period)).toEqual({
            bucketSize: "day",
            timeZone: "UTC",
            buckets: [
                { bucket: "2026-12-09", profitCents: 0 },
                { bucket: "2026-12-10", profitCents: 500 },
                { bucket: "2026-12-11", profitCents: 0 },
            ],
        });
    });

    it("Should return months for a period longer than 92 days", () => {
        const period = {
            accountId: ACCOUNT_ID,
            timeZone: "UTC",
            from: Date.parse("2026-09-01T00:00:00.000Z"),
            to: Date.parse("2026-12-21T00:00:00.000Z"),
        };

        expect(chartMockProfit([creditedMockTradeBuilder()], period).buckets.map(({ bucket }) => bucket)).toEqual([
            "2026-09",
            "2026-10",
            "2026-11",
            "2026-12",
        ]);
    });
});
