import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { ACTIVITY_LOG_EVENTS } from "@/contexts/activity/application/activity.log-events";
import { ACTIVITY_LOG, TRADE_HISTORY } from "@/contexts/activity/external/di/activity.identifiers";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    ACCOUNT_ID,
    COUNTER_BID,
    decided,
    ended,
    highest,
    HOUR,
    OPENING_PRICE,
    placed,
    RIVAL_BID,
    trade,
} from "../__builders__/entries.builder";
import { stateAfter } from "../__builders__/state.builder";
import { firstMessage, happen, presentState, watch } from "../__builders__/watching.builder";

const YESTERDAY = START_OF_TEST_MS - 24 * HOUR;
const RESPONSE_MS = 140;
const PROFIT = 90;
const ANOTHER_PROCESS = "another-process-1";

let container: Container;
let clock: ClockFakeAdapter;

describe("WatchActivityQueryHandler", () => {
    beforeEach(() => {
        clock = new ClockFakeAdapter();
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(clock);
    });

    describe("Opening a page", () => {
        it("Should tell the present state first, with the bot's time", async () => {
            happen(container, decided());

            const message = await firstMessage(container);

            expect(message).toMatchObject({ name: "state", data: { now: START_OF_TEST_MS, skins: [{}] } });
        });

        it("Should tell next what happened since the state, with no gap and no repeat", async () => {
            happen(container, decided());
            const page = await watch(container);
            happen(container, placed(OPENING_PRICE));
            await page.next();

            const next = await page.next();

            expect(next.value).toMatchObject({ name: "bid_placed", data: { priceCents: OPENING_PRICE } });
        });

        it("Should show the same skins a page builds from the live entries", async () => {
            const entries = [
                decided(),
                placed(OPENING_PRICE),
                highest("outbid", RIVAL_BID),
                placed(COUNTER_BID, { respondedInMs: RESPONSE_MS }),
            ];
            happen(container, ...entries);

            const { skins } = await presentState(container);

            expect(skins).toEqual(stateAfter(...entries).skins);
        });
    });

    describe("Coming back after a cut", () => {
        it("Should go on after the last message the page got", async () => {
            happen(container, decided(), placed(OPENING_PRICE));
            const [approval] = container.get(ACTIVITY_LOG).snapshotOf(ACCOUNT_ID).latest;

            const message = await firstMessage(container, approval?.id);

            expect(message.name).toBe("bid_placed");
        });

        it("Should start again with the present state after the bot restarted", async () => {
            const message = await firstMessage(container, ANOTHER_PROCESS);

            expect(message.name).toBe("state");
        });
    });

    describe("Counting", () => {
        it("Should count only what ended today, and since when it counts", async () => {
            happen(
                container,
                ended("lost", { itemId: "yesterday", at: YESTERDAY }),
                ended("lost", { itemId: "lost" }),
                ended("left", { itemId: "left" }),
                trade("credited", { itemId: "sold" }),
            );

            const { today } = await presentState(container);

            expect(today).toEqual({ won: 0, lost: 1, left: 1, sold: 1, lostAndLeftSince: START_OF_TEST_MS });
        });

        it("Should say it checks since the start when that was less than an hour ago", async () => {
            happen(container, decided());

            const { quiet } = await presentState(container);

            expect(quiet).toEqual({
                lastMatchAt: START_OF_TEST_MS,
                checkedItems: 1,
                checkedSince: START_OF_TEST_MS,
            });
        });

        it("Should count only the items checked in the last hour", async () => {
            happen(container, decided());
            clock.advance(2 * HOUR);

            const { quiet } = await presentState(container);

            expect(quiet).toMatchObject({ checkedItems: 0, checkedSince: START_OF_TEST_MS + HOUR });
        });
    });

    describe("Remembering the trades from before a restart", () => {
        it("Should fill the finished skins and the totals, but not the live entries", async () => {
            const sale = { key: "deposit:4:credited", entry: trade("credited", { profitCents: PROFIT }) };
            jest.spyOn(container.get(TRADE_HISTORY), "listLatest").mockResolvedValue([sale]);

            const { finished, today, entries } = await presentState(container);

            expect(finished).toMatchObject([{ result: "credited", profitCents: PROFIT }]);
            expect(today.sold).toBe(1);
            expect(entries).toEqual([]);
        });

        it("Should still show the live skins when the history can't be read", async () => {
            jest.spyOn(container.get(TRADE_HISTORY), "listLatest").mockRejectedValue(
                new Error("the database is locked"),
            );
            happen(container, decided());

            const { skins } = await presentState(container);

            expect(skins).toHaveLength(1);
            expect(logged(container).entriesOf(ACTIVITY_LOG_EVENTS.HISTORY_UNAVAILABLE)).toHaveLength(1);
        });
    });

    it("Should end when the page leaves, even while it waits for news", async () => {
        const page = await watch(container);
        await page.next();
        const waiting = page.next();

        await page.return?.();

        expect((await waiting).done).toBe(true);
    });
});
