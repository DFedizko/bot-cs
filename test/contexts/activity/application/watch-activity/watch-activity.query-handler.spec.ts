import type { ActivityFact } from "@/contexts/activity/application/activity-entry";
import { EMPTY_STATE } from "@/contexts/activity/application/projection/activity-state";
import { applyEntry } from "@/contexts/activity/application/projection/apply-entry";
import type { TradeHistory } from "@/contexts/activity/application/watch-activity/trade-history";
import { WatchActivityQuery } from "@/contexts/activity/application/watch-activity/watch-activity.query";
import { WatchActivityQueryHandler } from "@/contexts/activity/application/watch-activity/watch-activity.query-handler";
import type { PresentState } from "@/contexts/activity/application/watch-activity/watch-activity.response";
import { ActivityLogInMemory } from "@/contexts/activity/infrastructure/log/activity-log.in-memory";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ACCOUNT_ID, decided, ended, highest, placed, trade } from "../__builders__/entries.builder";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TIME_ZONE = "America/Sao_Paulo";
const NO_LOGGER = { warn: jest.fn() } as never;

let clock: ClockFakeAdapter;
let log: ActivityLogInMemory;
let history: ActivityFact[];
let brokenHistory: boolean;

const tradeHistory: TradeHistory = {
    listLatest: async () => {
        if (brokenHistory) throw new Error("the database is locked");
        return history;
    },
};
const watch = async (lastId?: string) => {
    const handler = new WatchActivityQueryHandler(log, tradeHistory, clock, NO_LOGGER);
    const { messages } = await handler.handle(
        new WatchActivityQuery({ accountId: ACCOUNT_ID, timeZone: TIME_ZONE, lastId }),
    );
    return messages[Symbol.asyncIterator]();
};
const presentState = async (): Promise<PresentState> => (await (await watch()).next()).value.data;
const happen = (...entries: ActivityFact["entry"][]) =>
    entries.forEach((entry) => log.append({ key: crypto.randomUUID(), entry }));

describe("WatchActivityQueryHandler", () => {
    beforeEach(() => {
        clock = new ClockFakeAdapter();
        log = new ActivityLogInMemory(clock, "run");
        history = [];
        brokenHistory = false;
    });

    it("Should tell the present state first, then what happens, with no gap and no repeat", async () => {
        happen(decided());
        const page = await watch();
        happen(placed(1_000));

        const [state, live] = [await page.next(), await page.next()];

        expect(state.value).toMatchObject({ id: "run-1", name: "state", data: { skins: [{ step: "approved" }] } });
        expect(live.value).toMatchObject({ id: "run-2", name: "bid_placed", data: { priceCents: 1_000 } });
    });

    it("Should go on from the last message a page got", async () => {
        happen(decided(), placed(1_000));

        const next = await (await watch("run-1")).next();

        expect(next.value).toMatchObject({ id: "run-2", name: "bid_placed" });
    });

    it.each(["older-1", "run-99", ""])("Should start again when it doesn't remember %p", async (lastId) => {
        happen(decided());

        expect((await (await watch(lastId)).next()).value.name).toBe("state");
    });

    it("Should tell on the first load the same skins a page builds from the live entries", async () => {
        const live = [decided(), placed(1_000), highest("outbid", 1_010), placed(1_020, { respondedInMs: 90 })];
        happen(...live);

        const { skins } = await presentState();

        expect(skins).toEqual(live.reduce(applyEntry, EMPTY_STATE).skins);
    });

    it("Should count the totals of the page's own day and say since when", async () => {
        happen(ended("lost", { itemId: "1", at: START_OF_TEST_MS - DAY }));
        happen(ended("lost", { itemId: "2" }), ended("left", { itemId: "3" }), trade("credited", { itemId: "4" }));
        clock.advance(1);

        const { today, now } = await presentState();

        expect(now).toBe(START_OF_TEST_MS + 1);
        expect(today).toEqual({ won: 0, lost: 1, left: 1, sold: 1, lostAndLeftSince: START_OF_TEST_MS });
    });

    it("Should say how many items it checked in the last hour, and since when", async () => {
        happen(decided());
        const early = (await presentState()).quiet;
        clock.advance(2 * HOUR);
        const late = (await presentState()).quiet;

        expect(early).toEqual({ lastMatchAt: START_OF_TEST_MS, checkedItems: 1, checkedSince: START_OF_TEST_MS });
        expect(late).toMatchObject({ checkedItems: 0, checkedSince: START_OF_TEST_MS + HOUR });
    });

    it("Should bring back the finished trades after a restart", async () => {
        history = [{ key: "deposit:4:credited", entry: trade("credited", { itemId: "4", profitCents: 90 }) }];

        const { finished, today, entries } = await presentState();

        expect([finished.length, today.sold, entries]).toEqual([1, 1, []]);
        expect(finished).toMatchObject([{ result: "credited", profitCents: 90 }]);
    });

    it("Should still tell the live activity when the history can't be read", async () => {
        brokenHistory = true;
        happen(decided());

        expect((await presentState()).skins).toHaveLength(1);
    });

    it("Should stop listening when the page leaves before anything happens", async () => {
        const page = await watch();
        await page.next();
        const waiting = page.next();

        await page.return?.();

        expect((await waiting).done).toBe(true);
    });
});
