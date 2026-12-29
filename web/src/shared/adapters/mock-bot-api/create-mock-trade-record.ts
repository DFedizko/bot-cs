import type { MockTradeRecord } from "./mock-trade-record";

type MockTradeRecordSeed = Partial<MockTradeRecord> & Pick<MockTradeRecord, "id" | "marketHashName">;

const MOCK_ACCOUNT_ID = 9000003;

export const createMockTradeRecord = (seed: MockTradeRecordSeed): MockTradeRecord => ({
    accountId: MOCK_ACCOUNT_ID,
    wearFloat: null,
    fadePercentage: null,
    bluePercentage: null,
    phase: null,
    stickers: null,
    charms: null,
    origin: "bot",
    status: "bought",
    purchaseId: null,
    depositId: null,
    assetId: null,
    purchaseCents: null,
    purchaseReferenceCents: null,
    aboveReferenceBps: null,
    listedCents: null,
    listedReferenceCents: null,
    saleCents: null,
    saleReferenceCents: null,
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
