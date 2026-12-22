import type { MockTradeRecord } from "./mock-trade-record";

type MockTradeRecordSeed = Partial<MockTradeRecord> & Pick<MockTradeRecord, "id" | "marketHashName">;

const MOCK_ACCOUNT_ID = 6528461;

export const createMockTradeRecord = (seed: MockTradeRecordSeed): MockTradeRecord => ({
    accountId: MOCK_ACCOUNT_ID,
    wearFloat: null,
    origin: "bot",
    status: "bought",
    purchaseId: null,
    depositId: null,
    assetId: null,
    purchaseCents: null,
    recommendedCents: null,
    aboveRecommendedBps: null,
    listedCents: null,
    saleCents: null,
    creditedCents: null,
    profitCents: null,
    returnBps: null,
    cycleTimeMs: null,
    dailyReturnPpm: null,
    boughtAt: null,
    receivedAt: null,
    tradeLockEndsAt: null,
    listedAt: null,
    soldAt: null,
    deliveredAt: null,
    reversalWindowEndsAt: null,
    creditedAt: null,
    notes: null,
    catalog: null,
    ...seed,
});
