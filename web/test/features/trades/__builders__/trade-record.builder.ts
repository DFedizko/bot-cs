import type { TradeRecord } from "@/features/trades/model/trade-record";

const STEAM_IMAGE = "https://community.akamai.steamstatic.com/economy/image/asiimov";

export const tradeRecordBuilder = (overrides: Partial<TradeRecord> = {}): TradeRecord => ({
    id: "019ae0f4-0001-7000-8000-000000000001",
    marketHashName: "AWP | Asiimov (Field-Tested)",
    status: "credited",
    origin: "bot",
    phase: null,
    wearFloat: 0.266,
    patternNumber: null,
    rarePatterns: [],
    costCents: 9200,
    aboveReferenceBps: -373,
    saleCents: 10500,
    profitCents: 1300,
    returnBps: 1413,
    cycleTimeMs: 792_000_000,
    dailyReturnPpm: 14794,
    boughtAt: "2026-12-01T12:00:00.000Z",
    tradeLockEndsAt: null,
    soldAt: "2026-12-06T12:00:00.000Z",
    catalog: { imageUrl: STEAM_IMAGE, rarity: "Covert" },
    currency: "COIN",
    ...overrides,
});
