import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    COUNTER_BID,
    decided,
    ended,
    followed,
    HOUR,
    ITEM_ID,
    OPENING_PRICE,
    placed,
    RIVAL_BID,
    sale,
} from "../__builders__/commands.builder";
import { happen, snapshot } from "../__builders__/activity.builder";
import { firstMessage, presentState, watch } from "../__builders__/watching.builder";

const YESTERDAY = START_OF_TEST_MS - 24 * HOUR;
const RESPONSE_MS = 140;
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
            await happen(container, decided());

            const message = await firstMessage(container);

            expect(message).toMatchObject({ name: "state", data: { now: START_OF_TEST_MS, skins: [{}] } });
        });

        it("Should tell next what happened since the state, with no gap and no repeat", async () => {
            await happen(container, decided());
            const page = await watch(container);
            await happen(container, placed(OPENING_PRICE));
            await page.next();

            const next = await page.next();

            expect(next.value).toMatchObject({ name: "bid_placed", data: { priceCents: OPENING_PRICE } });
        });

        it("Should show where an auction it is in stands", async () => {
            await happen(
                container,
                decided(),
                placed(OPENING_PRICE),
                followed("other", RIVAL_BID),
                placed(COUNTER_BID, { respondedInMs: RESPONSE_MS }),
            );

            const { skins } = await presentState(container);

            expect(skins).toMatchObject([
                {
                    itemId: ITEM_ID,
                    highestBid: { priceCents: COUNTER_BID, by: "us" },
                    ladder: { total: 3, ours: 2 },
                    respondedInMs: RESPONSE_MS,
                },
            ]);
        });

        it("Should change nothing by being read", async () => {
            await happen(container, decided());
            const before = snapshot(container);

            await presentState(container);

            expect(snapshot(container)).toEqual(before);
        });
    });

    describe("Coming back after a cut", () => {
        it("Should go on after the last message the page got", async () => {
            await happen(container, decided(), placed(OPENING_PRICE));
            const [approval] = snapshot(container).latest;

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
            await happen(
                container,
                ended("lost", { itemId: "yesterday", at: YESTERDAY }),
                ended("lost", { itemId: "lost" }),
                ended("left", { itemId: "left" }),
                sale("credited", { itemId: "sold" }),
            );

            const { today } = await presentState(container);

            expect(today).toEqual({ won: 0, lost: 1, left: 1, sold: 1, lostAndLeftSince: START_OF_TEST_MS });
        });

        it("Should say it checks since the start when that was less than an hour ago", async () => {
            await happen(container, decided());

            const { quiet } = await presentState(container);

            expect(quiet).toEqual({
                lastMatchAt: START_OF_TEST_MS,
                checkedItems: 1,
                checkedSince: START_OF_TEST_MS,
            });
        });

        it("Should count only the items checked in the last hour", async () => {
            await happen(container, decided());
            clock.advance(2 * HOUR);

            const { quiet } = await presentState(container);

            expect(quiet).toMatchObject({ checkedItems: 0, checkedSince: START_OF_TEST_MS + HOUR });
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
