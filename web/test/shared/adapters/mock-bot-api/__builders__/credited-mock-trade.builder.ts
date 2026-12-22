import { createMockTradeRecord } from "@/shared/adapters/mock-bot-api/create-mock-trade-record";
import type { MockTradeRecord } from "@/shared/adapters/mock-bot-api/mock-trade-record";

export const creditedMockTradeBuilder = (overrides: Partial<MockTradeRecord> = {}): MockTradeRecord =>
    createMockTradeRecord({
        id: "019ae0f4-0000-7000-8000-000000000001",
        marketHashName: "AWP | Asiimov (Field-Tested)",
        status: "credited",
        purchaseCents: 5000,
        creditedCents: 5500,
        profitCents: 500,
        returnBps: 1000,
        cycleTimeMs: 864_000_000,
        dailyReturnPpm: 9_576,
        creditedAt: "2026-12-10T15:00:00.000Z",
        ...overrides,
    });
