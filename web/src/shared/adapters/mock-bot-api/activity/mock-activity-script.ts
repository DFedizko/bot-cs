import { MOCK_ACTIVITY_SKINS } from "./mock-activity-skins";

export type MockActivityStep = { afterMs: number; kind: string; fields: Readonly<Record<string, unknown>> };

export const MOCK_AUCTION_MS = 40_000;

const AUCTION_ENDS_AFTER_MS = 26_000;
const { redline } = MOCK_ACTIVITY_SKINS;
const { itemName, maxCents, details } = redline;

const bid = (afterMs: number, priceCents: number, isCounterBid: boolean, respondedInMs: number) => ({
    afterMs,
    kind: "bid_placed",
    fields: { itemName, details, priceCents, isCounterBid, respondedInMs, endsAfterMs: AUCTION_ENDS_AFTER_MS },
});

const highestBid = (afterMs: number, kind: string, highestBidCents: number, numberOfBids: number) => ({
    afterMs,
    kind,
    fields: { itemName, details, highestBidCents, numberOfBids, maxCents, endsAfterMs: AUCTION_ENDS_AFTER_MS },
});

export const MOCK_AUCTION_SCRIPT: ReadonlyArray<MockActivityStep> = [
    {
        afterMs: 2_000,
        kind: "approved",
        fields: {
            ...redline,
            priceCents: 17_100,
            overMaxCents: 0,
            isAuction: true,
            endsAfterMs: AUCTION_ENDS_AFTER_MS,
        },
    },
    bid(5_000, 17_460, false, 212),
    highestBid(5_400, "leading", 17_460, 1),
    highestBid(12_000, "outbid", 17_910, 2),
    bid(12_184, 18_270, true, 184),
    highestBid(12_600, "leading", 18_270, 3),
    { afterMs: 26_000, kind: "won", fields: { itemName, details, priceCents: 18_270, maxCents } },
    {
        afterMs: 26_400,
        kind: "awaiting_offer",
        fields: { itemName, details, priceCents: 18_270, profitCents: null, untilAfterMs: 600_000 },
    },
    { afterMs: 38_000, kind: "received", fields: { itemName, details, priceCents: 18_270, profitCents: null } },
];
