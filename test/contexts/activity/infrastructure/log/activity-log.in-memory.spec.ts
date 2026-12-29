import type { ActivityFact } from "@/contexts/activity/application/activity-entry";
import { ActivityLogInMemory } from "@/contexts/activity/infrastructure/log/activity-log.in-memory";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import {
    ACCOUNT_ID,
    decided,
    ended,
    ITEM_ID,
    ITEM_NAME,
    placed,
    trade,
} from "../../application/__builders__/entries.builder";

const OTHER_ACCOUNT = 303120;
const PURCHASE = "purchase-7001";

const logOf = (processId: string) => new ActivityLogInMemory(new ClockFakeAdapter(), processId);
const fact = (key: string, entry: ActivityFact["entry"], alsoKnownAs?: string): ActivityFact => ({
    key,
    entry,
    alsoKnownAs,
});
const bids = (count: number) =>
    Array.from({ length: count }, (_, index) => fact(`bid-${index}`, placed(1_000 + index)));

let log: ActivityLogInMemory;

describe("ActivityLogInMemory", () => {
    beforeEach(() => {
        log = logOf("a1");
    });

    it("Should tell the entries after a position, then the new ones", async () => {
        bids(2).forEach((bid) => log.append(bid));
        const page = log.follow(ACCOUNT_ID, "a1-1");

        const [known, live] = [await page.next(), page.next()];
        log.append(fact("won", ended("won")));

        expect([known.value.id, (await live).value.id]).toEqual(["a1-2", "a1-3"]);
    });

    it("Should tell a page nothing about another account", async () => {
        const page = log.follow(ACCOUNT_ID, log.snapshotOf(ACCOUNT_ID).id);

        log.append(fact("other", placed(1, { accountId: OTHER_ACCOUNT })));
        log.append(fact("ours", placed(2)));

        expect((await page.next()).value.entry).toMatchObject({ accountId: ACCOUNT_ID, priceCents: 2 });
        expect(log.snapshotOf(OTHER_ACCOUNT).latest).toHaveLength(1);
    });

    it("Should keep an event that arrives twice once", () => {
        log.append(fact("same", placed(1_000)));
        log.append(fact("same", placed(1_000)));

        expect(log.snapshotOf(ACCOUNT_ID).latest).toHaveLength(1);
    });

    it("Should keep a limited number of entries and end a page left behind", async () => {
        const page = log.follow(ACCOUNT_ID, "a1-0");

        bids(ActivityLogInMemory.MAX_ENTRIES + 1).forEach((bid) => log.append(bid));

        expect((await page.next()).done).toBe(true);
        expect(log.snapshotOf(ACCOUNT_ID).latest).toHaveLength(ActivityLogInMemory.LATEST_ENTRIES);
    });

    it("Should hold only the positions of this process it still remembers", () => {
        bids(ActivityLogInMemory.MAX_ENTRIES + 5).forEach((bid) => log.append(bid));

        const held = ["a1-5", "a1-1005", "a1-4", "a1-1006", "b2-500", "a1-", "nonsense"].filter((id) => log.holds(id));

        expect(held).toEqual(["a1-5", "a1-1005"]);
    });

    it("Should stop listening when the page leaves, even while it waits", async () => {
        const page = log.follow(ACCOUNT_ID, "a1-0");
        const waiting = page.next();

        await page.return?.();
        log.append(fact("late", placed(1_000)));

        expect([(await waiting).done, (await page.next()).done]).toEqual([true, true]);
    });

    it("Should know a purchase by the item it was bought as", () => {
        log.append(fact("judged", decided()));
        log.append(fact("confirmed", trade("awaiting_offer"), PURCHASE));
        log.append(fact("received", trade("received", { itemId: PURCHASE, itemName: null, priceCents: null })));

        const { state, latest } = log.snapshotOf(ACCOUNT_ID);
        expect(state).toMatchObject({ skins: [], finished: [{ itemId: ITEM_ID, priceCents: 1_010 }] });
        expect(latest.at(-1)?.entry).toMatchObject({ itemId: ITEM_ID, itemName: ITEM_NAME });
    });

    it("Should show a trade once when history and the live events both tell it", () => {
        const received = fact("purchase:7001:received", trade("received", { itemId: PURCHASE }));
        log.append(fact("confirmed", trade("awaiting_offer"), PURCHASE));
        log.append(received);

        log.recall([received]);

        expect(log.snapshotOf(ACCOUNT_ID).state.finished).toHaveLength(1);
        expect(log.snapshotOf(ACCOUNT_ID).latest).toHaveLength(2);
    });

    it("Should go on with a purchase first known from history", () => {
        log.recall([fact("purchase:7001:opened", trade("bought", { itemId: PURCHASE }))]);

        log.append(fact("confirmed", trade("awaiting_offer"), PURCHASE));

        expect(log.snapshotOf(ACCOUNT_ID).state.skins).toMatchObject([{ itemId: PURCHASE, step: "awaiting_offer" }]);
    });

    it("Should learn from history the profit of a sale it saw live", () => {
        log.append(fact("credit", trade("credited")));

        log.recall([fact("credit", trade("credited", { profitCents: 90 }))]);

        expect(log.snapshotOf(ACCOUNT_ID).state.finished).toMatchObject([{ profitCents: 90 }]);
    });

    it("Should tell no history as if it happened now", () => {
        log.recall([fact("old", trade("received"))]);

        expect(log.snapshotOf(ACCOUNT_ID)).toMatchObject({ id: "a1-0", latest: [] });
    });
});
