import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { ActivityLog } from "@/contexts/activity/application/activity-log";
import type { BidPlacedEntry } from "@/contexts/activity/application/watch-activity/activity-entry";
import type { ActivityFeed } from "@/contexts/activity/application/watch-activity/activity-feed";
import { ACTIVITY_FEED, ACTIVITY_LOG } from "@/contexts/activity/external/di/activity.identifiers";
import { ActivityLogInMemory } from "@/contexts/activity/infrastructure/log/activity-log.in-memory";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import {
    ACCOUNT_ID,
    COUNTER_BID,
    ENDS_AT,
    ITEM_ID,
    ITEM_NAME,
    OPENING_PRICE,
} from "../../application/__builders__/commands.builder";

const OTHER_ACCOUNT = 303120;
const { MAX_ENTRIES, LATEST_ENTRIES } = ActivityLogInMemory;
const BID: BidPlacedEntry = {
    kind: "bid_placed",
    accountId: ACCOUNT_ID,
    at: START_OF_TEST_MS,
    itemId: ITEM_ID,
    itemName: ITEM_NAME,
    priceCents: OPENING_PRICE,
    isCounterBid: false,
    respondedInMs: null,
    endsAt: ENDS_AT,
};
const NEXT_BID: BidPlacedEntry = { ...BID, priceCents: COUNTER_BID };
const OTHER_ACCOUNT_BID: BidPlacedEntry = { ...BID, accountId: OTHER_ACCOUNT };

let container: Container;
let log: ActivityLog;
let feed: ActivityFeed;

const idAt = (position: number): string => feed.presentOf(ACCOUNT_ID).id.replace(/\d+$/, String(position));
const appendAll = (...entries: BidPlacedEntry[]): void => entries.forEach((entry) => log.append(entry));
const appendMany = (count: number): void => appendAll(...Array.from({ length: count }, () => BID));

describe("ActivityLogInMemory", () => {
    beforeEach(() => {
        container = testContainer();
        log = container.get(ACTIVITY_LOG);
        feed = container.get(ACTIVITY_FEED);
    });

    describe("Following", () => {
        it("Should tell what came after a position", async () => {
            appendAll(BID, NEXT_BID);

            const { value } = await feed.follow(ACCOUNT_ID, idAt(1)).next();

            expect(value).toEqual({ id: idAt(2), entry: NEXT_BID });
        });

        it("Should wait for what comes next", async () => {
            const next = feed.follow(ACCOUNT_ID, idAt(0)).next();

            log.append(BID);

            expect((await next).value).toEqual({ id: idAt(1), entry: BID });
        });

        it("Should skip what happened to another account", async () => {
            appendAll(OTHER_ACCOUNT_BID, BID);

            const { value } = await feed.follow(ACCOUNT_ID, idAt(0)).next();

            expect(value.entry).toEqual(BID);
        });

        it("Should end for a page left too far behind", async () => {
            const page = feed.follow(ACCOUNT_ID, idAt(0));
            appendMany(MAX_ENTRIES + 1);

            const { done } = await page.next();

            expect(done).toBe(true);
        });

        it("Should end when the page leaves, even while it waits", async () => {
            const page = feed.follow(ACCOUNT_ID, idAt(0));
            const waiting = page.next();

            await page.return?.();

            expect((await waiting).done).toBe(true);
        });
    });

    describe("Remembering positions", () => {
        beforeEach(() => appendMany(MAX_ENTRIES + 1));

        it.each([
            ["the oldest it can go on from", 1],
            ["the latest", MAX_ENTRIES + 1],
        ])("Should hold %s", (_name, position) => {
            const isHeld = feed.holds(idAt(position));

            expect(isHeld).toBe(true);
        });

        it.each([
            ["one it forgot", () => idAt(0)],
            ["one that didn't happen yet", () => idAt(MAX_ENTRIES + 2)],
            ["one of another process", () => "another-process-500"],
            ["an id without a position", () => idAt(1).slice(0, -1)],
        ])("Should not hold %s", (_name, idOf) => {
            const isHeld = feed.holds(idOf());

            expect(isHeld).toBe(false);
        });

        it("Should show only the latest entries", () => {
            const { latest } = feed.presentOf(ACCOUNT_ID);

            expect(latest).toHaveLength(LATEST_ENTRIES);
        });
    });
});
