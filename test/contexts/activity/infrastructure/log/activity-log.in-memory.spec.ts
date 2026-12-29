import type { ActivityFact } from "@/contexts/activity/application/activity-entry";
import { ActivityLogInMemory } from "@/contexts/activity/infrastructure/log/activity-log.in-memory";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import {
    ACCOUNT_ID,
    decided,
    ended,
    ITEM_ID,
    ITEM_NAME,
    OPENING_PRICE,
    placed,
    RIVAL_BID,
    trade,
} from "../../application/__builders__/entries.builder";

const PROCESS_ID = "this-process";
const OTHER_ACCOUNT = 303120;
const PROFIT = 90;
const PURCHASE = "purchase-7001";
const { MAX_ENTRIES, LATEST_ENTRIES } = ActivityLogInMemory;

const APPROVED: ActivityFact = { key: "approved", entry: decided() };
const BID: ActivityFact = { key: "bid", entry: placed(OPENING_PRICE) };
const WON: ActivityFact = { key: "won", entry: ended("won") };
const OTHER_ACCOUNT_BID: ActivityFact = {
    key: "another-account",
    entry: placed(OPENING_PRICE, { accountId: OTHER_ACCOUNT }),
};
const BOUGHT: ActivityFact = { key: "purchase:7001:opened", entry: trade("bought", { itemId: PURCHASE }) };
const CONFIRMED: ActivityFact = {
    key: "purchase:7001:receiving",
    alsoKnownAs: PURCHASE,
    entry: trade("awaiting_offer"),
};
const RECEIVED: ActivityFact = {
    key: "purchase:7001:received",
    entry: trade("received", { itemId: PURCHASE, itemName: null, priceCents: null }),
};

const idAt = (position: number): string => `${PROCESS_ID}-${position}`;
const appendAll = (...facts: ActivityFact[]): void => facts.forEach((fact) => log.append(fact));
const appendMany = (count: number): void =>
    appendAll(...Array.from({ length: count }, (_, index) => ({ ...BID, key: `bid-${index}` })));
const snapshot = () => log.snapshotOf(ACCOUNT_ID);

let log: ActivityLogInMemory;

describe("ActivityLogInMemory", () => {
    beforeEach(() => {
        log = new ActivityLogInMemory(new ClockFakeAdapter(), PROCESS_ID);
    });

    describe("Following", () => {
        it("Should tell what came after a position", async () => {
            appendAll(APPROVED, BID);

            const { value } = await log.follow(ACCOUNT_ID, idAt(1)).next();

            expect(value).toEqual({ id: idAt(2), entry: BID.entry });
        });

        it("Should wait for what comes next", async () => {
            const next = log.follow(ACCOUNT_ID, idAt(0)).next();

            log.append(WON);

            expect((await next).value).toEqual({ id: idAt(1), entry: WON.entry });
        });

        it("Should skip what happened to another account", async () => {
            appendAll(OTHER_ACCOUNT_BID, BID);

            const { value } = await log.follow(ACCOUNT_ID, idAt(0)).next();

            expect(value.entry).toEqual(BID.entry);
        });

        it("Should end for a page left too far behind", async () => {
            const page = log.follow(ACCOUNT_ID, idAt(0));
            appendMany(MAX_ENTRIES + 1);

            const { done } = await page.next();

            expect(done).toBe(true);
        });

        it("Should end when the page leaves, even while it waits", async () => {
            const page = log.follow(ACCOUNT_ID, idAt(0));
            const waiting = page.next();

            await page.return?.();

            expect((await waiting).done).toBe(true);
        });
    });

    describe("Remembering positions", () => {
        beforeEach(() => appendMany(MAX_ENTRIES + 1));

        it.each([
            ["the oldest it can go on from", idAt(1)],
            ["the latest", idAt(MAX_ENTRIES + 1)],
        ])("Should hold %s", (_name, id) => {
            expect(log.holds(id)).toBe(true);
        });

        it.each([
            ["one it forgot", idAt(0)],
            ["one that didn't happen yet", idAt(MAX_ENTRIES + 2)],
            ["one of another process", "another-process-500"],
            ["an id without a position", `${PROCESS_ID}-`],
        ])("Should not hold %s", (_name, id) => {
            expect(log.holds(id)).toBe(false);
        });

        it("Should show only the latest entries", () => {
            const { latest } = snapshot();

            expect(latest).toHaveLength(LATEST_ENTRIES);
        });
    });

    describe("Telling each fact once", () => {
        it("Should keep a fact that arrives twice once", () => {
            appendAll(BID, BID);

            expect(snapshot().latest).toHaveLength(1);
        });

        it("Should know a purchase by the item it was bought as", () => {
            appendAll(APPROVED, CONFIRMED, RECEIVED);

            const { state, latest } = snapshot();

            expect(state.finished).toMatchObject([{ itemId: ITEM_ID, priceCents: RIVAL_BID }]);
            expect(latest.at(-1)?.entry).toMatchObject({ itemId: ITEM_ID, itemName: ITEM_NAME });
        });

        it("Should show a trade once when history and the live events both tell it", () => {
            appendAll(CONFIRMED, RECEIVED);

            log.recall([RECEIVED]);

            expect(snapshot().state.finished).toHaveLength(1);
        });
    });

    describe("Recalling history", () => {
        it("Should go on with a purchase first known from history", () => {
            log.recall([BOUGHT]);

            log.append(CONFIRMED);

            expect(snapshot().state.skins).toMatchObject([{ itemId: PURCHASE, step: "awaiting_offer" }]);
        });

        it("Should learn the profit of a sale it saw live", () => {
            const key = "deposit:4:credited";
            log.append({ key, entry: trade("credited") });

            log.recall([{ key, entry: trade("credited", { profitCents: PROFIT }) }]);

            expect(snapshot().state.finished).toMatchObject([{ profitCents: PROFIT }]);
        });

        it("Should not tell it as if it happened now", () => {
            log.recall([RECEIVED]);

            expect(snapshot()).toMatchObject({ id: idAt(0), latest: [] });
        });
    });
});
