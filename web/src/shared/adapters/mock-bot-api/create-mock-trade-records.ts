import { createMockTradeRecord } from "./create-mock-trade-record";
import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockTradeRecord } from "./mock-trade-record";
import { MOCK_TRADE_RECORD_EXAMPLES } from "./mock-trade-record-examples";

const FILLER_COUNT = 18;
const FILLER_NAMES = [
    "AK-47 | Redline (Field-Tested)",
    "M4A1-S | Printstream (Minimal Wear)",
    "AWP | Asiimov (Field-Tested)",
];
const OLDEST_EXAMPLE_AT = Date.parse("2026-11-27T12:00:00.000Z");
const DAY = 86_400_000;
const BASE_COST = 5000;
const COST_STEP = 100;
const SALE_SWINGS = [400, -200, 900, 150];
const ABOVE_REFERENCE_BPS = [-600, -450, -312, 120];
const FLOATS = [0.153, 0.27, 0.381, 0.0712];
const CYCLE_DAYS = [8, 10, 13, 9, 11];
const BASIS_POINTS = 10_000;
const PARTS_PER_MILLION = 1_000_000;
const ONE = 1;
const LOCK_LEFT_MS = 2 * DAY + 14_700_000;

const compound = (returnRatio: number, days: number) =>
    Math.round(((ONE + returnRatio) ** (ONE / days) - ONE) * PARTS_PER_MILLION);

const toFiller = (_: unknown, position: number): MockTradeRecord => {
    const cost = BASE_COST + position * COST_STEP;
    const sale = cost + SALE_SWINGS[position % SALE_SWINGS.length];
    const days = CYCLE_DAYS[position % CYCLE_DAYS.length];
    const boughtAt = OLDEST_EXAMPLE_AT - (position + ONE) * DAY;
    const profit = sale - cost;
    return createMockTradeRecord({
        id: `019ae0f4-1${String(position).padStart(3, "0")}-7000-8000-000000000000`,
        marketHashName: FILLER_NAMES[position % FILLER_NAMES.length],
        status: "credited",
        wearFloat: FLOATS[position % FLOATS.length],
        purchaseCents: cost,
        aboveReferenceBps: ABOVE_REFERENCE_BPS[position % ABOVE_REFERENCE_BPS.length],
        listedCents: sale,
        saleCents: sale,
        creditedCents: sale,
        profitCents: profit,
        returnBps: Math.round((profit * BASIS_POINTS) / cost),
        cycleTimeMs: days * DAY,
        dailyReturnPpm: compound(profit / cost, days),
        boughtAt: new Date(boughtAt).toISOString(),
        soldAt: new Date(boughtAt + (days - ONE) * DAY).toISOString(),
        creditedAt: new Date(boughtAt + days * DAY).toISOString(),
    });
};

const createLockedRecord = (): MockTradeRecord =>
    createMockTradeRecord({
        id: "019ae0f4-0007-7000-8000-000000000007",
        marketHashName: "M4A1-S | Printstream (Minimal Wear)",
        status: "trade_locked",
        wearFloat: 0.112,
        purchaseCents: 17500,
        aboveReferenceBps: -620,
        boughtAt: "2026-12-05T12:00:00.000Z",
        tradeLockEndsAt: new Date(Date.now() + LOCK_LEFT_MS).toISOString(),
    });

const withCatalog =
    (catalog: ReadonlyArray<MockCatalogItem>) =>
    (record: MockTradeRecord): MockTradeRecord => {
        const item = catalog.find(({ marketHashName }) => marketHashName === record.marketHashName);
        return { ...record, catalog: item ? { imageUrl: item.imageUrl, rarity: item.rarity } : null };
    };

export function createMockTradeRecords(catalog: ReadonlyArray<MockCatalogItem>): Array<MockTradeRecord> {
    const fillers = Array.from({ length: FILLER_COUNT }, toFiller);
    return [...MOCK_TRADE_RECORD_EXAMPLES, createLockedRecord(), ...fillers].map(withCatalog(catalog));
}
