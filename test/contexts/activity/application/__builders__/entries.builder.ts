import type {
    AuctionEndedEntry,
    BidPlacedEntry,
    DecidedEntry,
    BidRefusedEntry,
    HighestBidEntry,
    SeenEntry,
    TradeEntry,
} from "@/contexts/activity/application/activity-entry";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

export const ACCOUNT_ID = 303119;
export const ITEM_ID = "item-9001";
export const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
export const ENDS_AT = START_OF_TEST_MS + 180_000;
export const MAX_CENTS = 1_300;
export const OPENING_PRICE = 1_000;
export const RIVAL_BID = 1_010;
export const COUNTER_BID = 1_020;
export const RECOMMENDED_PRICE = 1_050;
export const AVAILABLE = 5;
export const SECOND = 1_000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const LATER = START_OF_TEST_MS + SECOND;
const ITEM = { accountId: ACCOUNT_ID, itemId: ITEM_ID, itemName: ITEM_NAME, at: START_OF_TEST_MS };

export const decided = (overrides: Partial<DecidedEntry> = {}): DecidedEntry => ({
    ...ITEM,
    kind: "approved",
    priceCents: OPENING_PRICE,
    recommendedPriceCents: RECOMMENDED_PRICE,
    maxCents: MAX_CENTS,
    overMaxCents: 0,
    rule: { type: "value", value: MAX_CENTS },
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
    maxCents: MAX_CENTS,
    endsAt: ENDS_AT,
    ...overrides,
});

export const ended = (
    kind: AuctionEndedEntry["kind"],
    overrides: Partial<AuctionEndedEntry> = {},
): AuctionEndedEntry => ({ ...ITEM, kind, priceCents: RIVAL_BID, maxCents: MAX_CENTS, ...overrides });

export const trade = (kind: TradeEntry["kind"], overrides: Partial<TradeEntry> = {}): TradeEntry => ({
    ...ITEM,
    kind,
    priceCents: RIVAL_BID,
    profitCents: null,
    until: null,
    ...overrides,
});

export const refused = (overrides: Partial<BidRefusedEntry> = {}): BidRefusedEntry => ({
    ...ITEM,
    kind: "bid_refused",
    priceCents: OPENING_PRICE,
    reason: "low_balance",
    availableCents: AVAILABLE,
    ...overrides,
});

export const seen = (count: number, at = START_OF_TEST_MS): SeenEntry => ({
    kind: "seen",
    accountId: ACCOUNT_ID,
    at,
    count,
    latestName: "P250 | Sand Dune (Field-Tested)",
});
