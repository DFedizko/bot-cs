import type {
    AuctionEndedEntry,
    BidPlacedEntry,
    DecidedEntry,
    HighestBidEntry,
    TradeEntry,
} from "@/contexts/activity/application/activity-entry";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

export const ACCOUNT_ID = 303119;
export const ITEM_ID = "item-9001";
export const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
export const ENDS_AT = START_OF_TEST_MS + 180_000;
const ITEM = { accountId: ACCOUNT_ID, itemId: ITEM_ID, itemName: ITEM_NAME, at: START_OF_TEST_MS };

export const decided = (overrides: Partial<DecidedEntry> = {}): DecidedEntry => ({
    ...ITEM,
    kind: "approved",
    priceCents: 1_000,
    recommendedPriceCents: 1_050,
    maxCents: 1_300,
    overMaxCents: 0,
    rule: { type: "value", value: 1_300 },
    isAuction: true,
    endsAt: ENDS_AT,
    details: null,
    seller: null,
    ...overrides,
});

export const placed = (priceCents: number, overrides: Partial<BidPlacedEntry> = {}): BidPlacedEntry => ({
    ...ITEM,
    kind: "bid_placed",
    priceCents,
    isCounterBid: false,
    respondedInMs: null,
    endsAt: ENDS_AT,
    ...overrides,
});

export const highest = (
    kind: HighestBidEntry["kind"],
    highestBidCents: number,
    overrides: Partial<HighestBidEntry> = {},
): HighestBidEntry => ({
    ...ITEM,
    kind,
    highestBidCents,
    numberOfBids: null,
    maxCents: 1_300,
    endsAt: ENDS_AT,
    ...overrides,
});

export const ended = (
    kind: AuctionEndedEntry["kind"],
    overrides: Partial<AuctionEndedEntry> = {},
): AuctionEndedEntry => ({ ...ITEM, kind, priceCents: 1_010, maxCents: 1_300, ...overrides });

export const trade = (kind: TradeEntry["kind"], overrides: Partial<TradeEntry> = {}): TradeEntry => ({
    ...ITEM,
    kind,
    priceCents: 1_010,
    profitCents: null,
    until: null,
    ...overrides,
});
