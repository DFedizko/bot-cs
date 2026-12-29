import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { ActivityLog } from "@/contexts/activity/application/activity-log";
import { ACTIVITY_LOG } from "@/contexts/activity/external/di/activity.identifiers";
import type { ActivityFact } from "@/contexts/activity/application/activity-entry";
import { ActivityLogInMemory } from "@/contexts/activity/infrastructure/log/activity-log.in-memory";
import {
    ACCOUNT_ID,
    decided,
    ended,
    ITEM_ID,
    ITEM_NAME,
    LATER,
    OPENING_PRICE,
    placed,
    RIVAL_BID,
    trade,
} from "../../application/__builders__/entries.builder";

const MORE_THAN_FINISHED_KEEPS = 31;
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

const REVERSED: ActivityFact = { key: "deposit:4:reversed", entry: trade("sale_reversed") };
const BUYER_FOUND: ActivityFact = { key: "deposit:4:sold", entry: trade("buyer_found") };

let container: Container;
let log: ActivityLog;

const idAt = (position: number): string => snapshot().id.replace(/\d+$/, String(position));
const finishManyOthers = (): void =>
    appendAll(
        ...Array.from({ length: MORE_THAN_FINISHED_KEEPS }, (_, index) => ({
            key: `lost-${index}`,
            entry: ended("lost", { itemId: `lost-${index}`, at: LATER + index }),
        })),
    );
const appendAll = (...facts: ActivityFact[]): void => facts.forEach((fact) => log.append(fact));
const appendMany = (count: number): void =>
    appendAll(...Array.from({ length: count }, (_, index) => ({ ...BID, key: `bid-${index}` })));
const snapshot = () => log.snapshotOf(ACCOUNT_ID);

describe("ActivityLogInMemory", () => {
    beforeEach(() => {
        container = testContainer();
        log = container.get(ACTIVITY_LOG);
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
            ["the oldest it can go on from", 1],
            ["the latest", MAX_ENTRIES + 1],
        ])("Should hold %s", (_name, position) => {
            const isHeld = log.holds(idAt(position));

            expect(isHeld).toBe(true);
        });

        it.each([
            ["one it forgot", () => idAt(0)],
            ["one that didn't happen yet", () => idAt(MAX_ENTRIES + 2)],
            ["one of another process", () => "another-process-500"],
            ["an id without a position", () => idAt(1).slice(0, -1)],
        ])("Should not hold %s", (_name, idOf) => {
            const isHeld = log.holds(idOf());

            expect(isHeld).toBe(false);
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

        it.each([
            ["purchase", [CONFIRMED, RECEIVED], [BOUGHT, RECEIVED]],
            ["sale", [REVERSED], [BUYER_FOUND, REVERSED]],
        ])("Should not bring back a %s that ended long ago", (_name, live, history) => {
            appendAll(...live);
            finishManyOthers();

            log.recall(history);

            expect(snapshot().state.skins).toEqual([]);
        });

        it("Should name and price a purchase that ended live before its history was read", () => {
            log.append(RECEIVED);

            log.recall([{ ...RECEIVED, entry: trade("received", { itemId: PURCHASE }) }]);

            expect(snapshot().state.finished).toMatchObject([{ itemName: ITEM_NAME, priceCents: RIVAL_BID }]);
        });

        it("Should not tell it as if it happened now", () => {
            log.recall([RECEIVED]);

            expect(snapshot()).toMatchObject({ id: idAt(0), latest: [] });
        });
    });
});
