import type { MockBiddingPause } from "../create-mock-bidding-pauses";
import { MOCK_ACTIVITY_SKINS } from "./mock-activity-skins";
import type { MockActivitySkin } from "./mock-activity-skins";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const { doppler, asiimov, redline, kilowattCase } = MOCK_ACTIVITY_SKINS;

const createSkin = (skin: MockActivitySkin, itemId: string, firstSeenAt: number) => ({
    ...skin,
    itemId,
    firstSeenAt,
    endsAt: null,
    openingPriceCents: null,
    highestBid: null,
    ladder: { bids: [], total: 0, ours: 0 },
    respondedInMs: null,
    refusal: null,
    priceCents: null,
    until: null,
});

const createLeadingSkin = (now: number) => {
    const at = now - 20 * SECOND;
    const bids = [
        { priceCents: 116_100, by: "us", at: at - 9 * SECOND },
        { priceCents: 117_230, by: "other", at: at - SECOND },
        { priceCents: 118_400, by: "us", at },
    ];
    return {
        ...createSkin(doppler, "900000101", now - 40 * SECOND),
        stage: "bidding",
        step: "leading",
        stepAt: at,
        endsAt: now + 4 * MINUTE,
        openingPriceCents: 115_000,
        highestBid: bids.at(-1),
        ladder: { bids, total: bids.length, ours: 2 },
        respondedInMs: 171,
    };
};

const createWaitingSkin = (now: number) => ({
    ...createSkin(asiimov, "900000102", now - 6 * MINUTE),
    stage: "receiving",
    step: "awaiting_offer",
    stepAt: now - 3 * MINUTE,
    priceCents: 11_820,
    until: now + 9 * MINUTE,
});

const createListedCase = (now: number) => ({
    ...createSkin(kilowattCase, "900000103", now - 8 * MINUTE),
    stage: "selling",
    step: "listed",
    stepAt: now - 5 * MINUTE,
    priceCents: 48,
});

const createFinished = (now: number) => [
    {
        itemId: "900000090",
        itemName: asiimov.itemName,
        details: asiimov.details,
        result: "won",
        priceCents: 11_820,
        profitCents: null,
        endedAt: now - 3 * MINUTE,
    },
    {
        itemId: "900000091",
        itemName: redline.itemName,
        details: redline.details,
        result: "credited",
        priceCents: 9_310,
        profitCents: 710,
        endedAt: now - 11 * MINUTE,
    },
    {
        itemId: "900000092",
        itemName: doppler.itemName,
        details: doppler.details,
        result: "left",
        priceCents: 124_000,
        profitCents: null,
        endedAt: now - 26 * MINUTE,
    },
];

type MockSituation = { bidding: MockBiddingPause; isQuiet: boolean };

export function createMockActivityState(now: number, { bidding, isQuiet }: MockSituation) {
    const trades = [createWaitingSkin(now), createListedCase(now)];
    const startedAt = now - 3 * HOUR;
    return {
        now,
        startedAt,
        connection: { isConnected: true, since: startedAt, attempt: null },
        bidding,
        skins: isQuiet ? trades : [createLeadingSkin(now), ...trades],
        finished: createFinished(now),
        today: { won: 4, lost: 3, left: 2, sold: 3, lostAndLeftSince: startedAt },
        quiet: { lastMatchAt: now - 40 * SECOND, checkedItems: 1_284, checkedSince: now - HOUR },
        entries: [],
    };
}
