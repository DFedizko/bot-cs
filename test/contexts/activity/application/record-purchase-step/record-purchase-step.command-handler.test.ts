import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { activityAfter, happen, toldEntries } from "../__builders__/activity.builder";
import {
    ITEM_ID,
    ITEM_NAME,
    LATER,
    MAX_CENTS,
    RIVAL_BID,
    decided,
    ended,
    followed,
    purchase,
} from "../__builders__/commands.builder";

const PURCHASE = "purchase-7001";
const CONFIRMED = purchase("awaiting_offer", { alias: PURCHASE });
const RECEIVED = purchase("received", { itemId: PURCHASE, itemName: null, priceCents: null });

let container: Container;

describe("RecordPurchaseStepCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should wait for the seller after a win, even when the purchase is dated before it", async () => {
        const { skins } = await activityAfter(
            container,
            ended("won"),
            purchase("awaiting_offer", { at: START_OF_TEST_MS - 1 }),
        );

        expect(skins).toMatchObject([{ stage: "receiving", step: "awaiting_offer" }]);
    });

    it("Should finish the item once it is received", async () => {
        const { skins, finished } = await activityAfter(
            container,
            ended("won"),
            purchase("offer_accepted"),
            purchase("received"),
        );

        expect(skins).toEqual([]);
        expect(finished).toMatchObject([{ itemId: ITEM_ID, result: "received" }]);
    });

    it("Should not go back when older steps arrive late", async () => {
        const { skins } = await activityAfter(
            container,
            purchase("offer_accepted"),
            ended("won"),
            followed("other", RIVAL_BID),
        );

        expect(skins).toMatchObject([{ stage: "receiving", step: "offer_accepted" }]);
    });

    it("Should believe a purchase over an auction it called lost", async () => {
        const { skins, finished, outcomes } = await activityAfter(container, ended("lost"), purchase("awaiting_offer"));

        expect(skins).toMatchObject([{ stage: "receiving" }]);
        expect(finished).toEqual([]);
        expect(outcomes).toMatchObject([{ result: "won" }]);
    });

    it("Should learn what a direct purchase looks like when the decision is told after it", async () => {
        const { skins } = await activityAfter(
            container,
            purchase("bought", { at: LATER }),
            decided({ isAuction: false }),
        );

        expect(skins).toMatchObject([{ step: "bought", maxCents: MAX_CENTS, firstSeenAt: START_OF_TEST_MS }]);
    });

    it("Should count an item as won once, whatever tells it", async () => {
        const { outcomes } = await activityAfter(
            container,
            ended("won"),
            purchase("awaiting_offer"),
            purchase("received"),
        );

        expect(outcomes).toMatchObject([{ itemId: ITEM_ID, result: "won" }]);
    });

    describe("Knowing a purchase by the item it was bought as", () => {
        it("Should finish the item's own card", async () => {
            const { finished } = await activityAfter(container, decided(), CONFIRMED, RECEIVED);

            expect(finished).toMatchObject([{ itemId: ITEM_ID, priceCents: RIVAL_BID }]);
        });

        it("Should tell the item's own id and name", async () => {
            await happen(container, decided(), CONFIRMED, RECEIVED);

            expect(toldEntries(container).at(-1)).toMatchObject({ itemId: ITEM_ID, itemName: ITEM_NAME });
        });
    });

    it("Should tell a fact that arrives twice once", async () => {
        await happen(container, RECEIVED, RECEIVED);

        expect(toldEntries(container)).toHaveLength(1);
    });
});
