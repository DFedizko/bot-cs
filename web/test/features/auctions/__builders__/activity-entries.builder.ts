import type {
    AuctionEndedEntry,
    BidPlacedEntry,
    BidRefusedEntry,
    ConnectionEntry,
    DecidedEntry,
    HighestBidEntry,
    PauseEntry,
    SeenEntry,
    TradeEntry,
} from "@/features/auctions/model/activity/activity-entry";
import { MINUTE, NOW, SECOND } from "./auction-times";

type Kind<TEntry extends { kind: string }> = TEntry["kind"];

export const ITEM_ID = "700000001";
export const ITEM_NAME = "StatTrak™ AK-47 | Vulcan (Field-Tested)";
export const MAX_CENTS = 20_807;
export const OPENING_CENTS = 17_100;

const item = { accountId: 9_000_003, at: NOW, itemId: ITEM_ID, itemName: ITEM_NAME, details: null };

export const decidedEntry = (kind: Kind<DecidedEntry>, overrides: Partial<DecidedEntry> = {}): DecidedEntry => ({
    ...item,
    kind,
    priceCents: OPENING_CENTS,
    recommendedPriceCents: 21_450,
    maxCents: MAX_CENTS,
    overMaxCents: 0,
    rule: { type: "percentage", value: "-3" },
    isAuction: true,
    endsAt: NOW + 2 * MINUTE,
    details: {
        imageUrl: "https://images.test/vulcan.png",
        type: "Rifle",
        rarity: "Covert",
        wearName: "Field-Tested",
        wearFloat: 0.1534827,
        stickers: [{ name: "Sample Lion (Holo)", imageUrl: null, wear: 0.12 }],
        fadePercentage: null,
        bluePercentage: null,
    },
    seller: { deliveryRate: 0.987, deliveryMinutes: 4 },
    ...overrides,
});

export const bidPlacedEntry = (overrides: Partial<BidPlacedEntry> = {}): BidPlacedEntry => ({
    ...item,
    kind: "bid_placed",
    priceCents: 17_460,
    isCounterBid: false,
    respondedInMs: 184,
    endsAt: NOW + 2 * MINUTE,
    ...overrides,
});

export const bidRefusedEntry = (overrides: Partial<BidRefusedEntry> = {}): BidRefusedEntry => ({
    ...item,
    kind: "bid_refused",
    priceCents: 17_460,
    reason: "low_balance",
    availableCents: 9_000,
    ...overrides,
});

export const highestBidEntry = (
    kind: Kind<HighestBidEntry>,
    overrides: Partial<HighestBidEntry> = {},
): HighestBidEntry => ({
    ...item,
    kind,
    highestBidCents: 17_910,
    numberOfBids: null,
    maxCents: MAX_CENTS,
    endsAt: NOW + 2 * MINUTE,
    ...overrides,
});

export const auctionEndedEntry = (
    kind: Kind<AuctionEndedEntry>,
    overrides: Partial<AuctionEndedEntry> = {},
): AuctionEndedEntry => ({ ...item, kind, priceCents: 18_270, maxCents: MAX_CENTS, ...overrides });

export const tradeEntry = (kind: Kind<TradeEntry>, overrides: Partial<TradeEntry> = {}): TradeEntry => ({
    ...item,
    kind,
    priceCents: null,
    profitCents: null,
    until: null,
    ...overrides,
});

export const seenEntry = (overrides: Partial<SeenEntry> = {}): SeenEntry => ({
    accountId: item.accountId,
    at: NOW + SECOND,
    kind: "seen",
    count: 4,
    latestName: "P250 | Sand Dune (Field-Tested)",
    ...overrides,
});

export const pauseEntry = (kind: Kind<PauseEntry>, overrides: Partial<PauseEntry> = {}): PauseEntry => ({
    accountId: item.accountId,
    at: NOW,
    kind,
    ...overrides,
});

export const connectionEntry = (
    kind: Kind<ConnectionEntry>,
    overrides: Partial<ConnectionEntry> = {},
): ConnectionEntry => ({ accountId: item.accountId, at: NOW, kind, attempt: null, ...overrides });
