import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import type { PastTradeStep } from "@/contexts/activity/application/account-activity/account-activity";
import { ACTIVITY_LOG_EVENTS } from "@/contexts/activity/application/activity.log-events";
import { RecallTradesCommand } from "@/contexts/activity/application/recall-trades/recall-trades.command";
import { TRADE_HISTORY } from "@/contexts/activity/external/di/activity.identifiers";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { happen, snapshot, toldEntries } from "../__builders__/activity.builder";
import {
    ACCOUNT_ID,
    ended,
    ITEM_ID,
    ITEM_NAME,
    LATER,
    OPENING_PRICE,
    purchase,
    RIVAL_BID,
    sale,
} from "../__builders__/commands.builder";

const MORE_THAN_FINISHED_KEEPS = 31;
const PROFIT = 90;
const PURCHASE = "purchase-7001";
const RECALL = new RecallTradesCommand(ACCOUNT_ID);

const pastStep = (past: Pick<PastTradeStep, "factKey" | "step"> & Partial<PastTradeStep>): PastTradeStep => ({
    itemId: ITEM_ID,
    itemName: ITEM_NAME,
    at: START_OF_TEST_MS,
    priceCents: RIVAL_BID,
    profitCents: null,
    until: null,
    ...past,
});
const BOUGHT = pastStep({ factKey: "purchase:7001:opened", step: "bought", itemId: PURCHASE });
const RECEIVED = pastStep({ factKey: "purchase:7001:received", step: "received", itemId: PURCHASE, priceCents: null });
const BUYER_FOUND = pastStep({ factKey: "deposit:4:sold", step: "buyer_found" });
const REVERSED = pastStep({ factKey: "deposit:4:reversed", step: "sale_reversed" });
const CREDITED = pastStep({ factKey: "deposit:4:credited", step: "credited", profitCents: PROFIT });
const LIVE_CONFIRMED = purchase("awaiting_offer", { alias: PURCHASE });
const LIVE_RECEIVED = purchase("received", {
    factKey: RECEIVED.factKey,
    itemId: PURCHASE,
    itemName: null,
    priceCents: null,
});
const LIVE_REVERSED = sale("sale_reversed", { factKey: REVERSED.factKey });
const manyLosses = () =>
    Array.from({ length: MORE_THAN_FINISHED_KEEPS }, (_, index) =>
        ended("lost", { itemId: `lost-${index}`, at: LATER + index }),
    );

let container: Container;

const remember = (...steps: PastTradeStep[]): void => {
    jest.spyOn(container.get(TRADE_HISTORY), "listLatest").mockResolvedValue(steps);
};
const activity = () => snapshot(container).activity;

describe("RecallTradesCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should fill the finished skins and the outcomes", async () => {
        remember(CREDITED);

        await happen(container, RECALL);

        expect(activity()).toMatchObject({
            finished: [{ result: "credited", profitCents: PROFIT }],
            outcomes: [{ result: "sold" }],
        });
    });

    it("Should not tell it as if it happened now", async () => {
        remember(CREDITED);

        await happen(container, RECALL);

        expect(toldEntries(container)).toEqual([]);
    });

    it("Should go on with a purchase first known from history", async () => {
        remember(BOUGHT);
        await happen(container, RECALL);

        await happen(container, LIVE_CONFIRMED);

        expect(activity().skins).toMatchObject([{ itemId: PURCHASE, step: "awaiting_offer" }]);
    });

    it("Should keep what the history says last about a step", async () => {
        remember(CREDITED, { ...CREDITED, priceCents: OPENING_PRICE });

        await happen(container, RECALL);

        expect(activity().finished).toMatchObject([{ priceCents: OPENING_PRICE }]);
    });

    describe("When the live events already told the trade", () => {
        it("Should show it once", async () => {
            remember(RECEIVED);
            await happen(container, LIVE_CONFIRMED, LIVE_RECEIVED);

            await happen(container, RECALL);

            expect(activity().finished).toHaveLength(1);
        });

        it("Should learn the profit of a sale", async () => {
            remember(CREDITED);
            await happen(container, sale("credited", { factKey: CREDITED.factKey }));

            await happen(container, RECALL);

            expect(activity().finished).toMatchObject([{ profitCents: PROFIT }]);
        });

        it("Should learn the name of a purchase that ended before its history was read", async () => {
            remember(RECEIVED);
            await happen(container, LIVE_RECEIVED);

            await happen(container, RECALL);

            expect(activity().finished).toMatchObject([{ itemName: ITEM_NAME }]);
        });

        it.each([
            ["purchase", [LIVE_CONFIRMED, LIVE_RECEIVED], [BOUGHT, RECEIVED]],
            ["sale", [LIVE_REVERSED], [BUYER_FOUND, REVERSED]],
        ])("Should not bring back a %s that ended long ago", async (_name, live, history) => {
            remember(...history);
            await happen(container, ...live, ...manyLosses());

            await happen(container, RECALL);

            expect(activity().skins).toEqual([]);
        });
    });

    it("Should log a history it can't read and go on", async () => {
        const failure = new Error("the database is locked");
        jest.spyOn(container.get(TRADE_HISTORY), "listLatest").mockRejectedValue(failure);

        await happen(container, RECALL);

        expect(logged(container).entriesOf(ACTIVITY_LOG_EVENTS.HISTORY_UNAVAILABLE)).toHaveLength(1);
    });
});
