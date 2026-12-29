import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { decided, ended, highest, ITEM_ID, LATER, MAX_CENTS, RIVAL_BID, trade } from "../__builders__/entries.builder";
import { stateAfter } from "../__builders__/state.builder";

const SALE_PRICE = 1_500;
const PROFIT = 490;

describe("Applying the steps of a trade", () => {
    describe("Receiving a bought item", () => {
        it("Should wait for the seller after a win, even when the purchase is dated before it", () => {
            const { skins } = stateAfter(ended("won"), trade("awaiting_offer", { at: START_OF_TEST_MS - 1 }));

            expect(skins).toMatchObject([{ stage: "receiving", step: "awaiting_offer" }]);
        });

        it("Should finish the item once it is received", () => {
            const { skins, finished } = stateAfter(ended("won"), trade("offer_accepted"), trade("received"));

            expect(skins).toEqual([]);
            expect(finished).toMatchObject([{ itemId: ITEM_ID, result: "received" }]);
        });

        it("Should not go back when older steps arrive late", () => {
            const { skins } = stateAfter(trade("offer_accepted"), ended("won"), highest("outbid", RIVAL_BID));

            expect(skins).toMatchObject([{ stage: "receiving", step: "offer_accepted" }]);
        });

        it("Should believe a purchase over an auction it called lost", () => {
            const { skins, finished, outcomes } = stateAfter(ended("lost"), trade("awaiting_offer"));

            expect(skins).toMatchObject([{ stage: "receiving" }]);
            expect(finished).toEqual([]);
            expect(outcomes).toMatchObject([{ result: "won" }]);
        });

        it("Should learn what a direct purchase looks like when the decision is told after it", () => {
            const { skins } = stateAfter(trade("bought", { at: LATER }), decided({ isAuction: false }));

            expect(skins).toMatchObject([{ step: "bought", maxCents: MAX_CENTS, firstSeenAt: START_OF_TEST_MS }]);
        });

        it("Should count an item as won once, whatever tells it", () => {
            const { outcomes } = stateAfter(ended("won"), trade("awaiting_offer"), trade("received"));

            expect(outcomes).toMatchObject([{ itemId: ITEM_ID, result: "won" }]);
        });
    });

    describe("Selling an item", () => {
        it("Should say until when the coins are held", () => {
            const { skins } = stateAfter(trade("listed"), trade("buyer_found"), trade("held", { until: LATER }));

            expect(skins).toMatchObject([{ stage: "selling", step: "held", until: LATER }]);
        });

        it("Should stay at the hold when the accepted offer is told late", () => {
            const { skins } = stateAfter(trade("listed"), trade("held"), trade("sale_accepted", { at: LATER }));

            expect(skins).toMatchObject([{ step: "held" }]);
        });

        it("Should finish the sale with its profit when the coins arrive", () => {
            const credited = trade("credited", { priceCents: SALE_PRICE, profitCents: PROFIT });

            const { finished, outcomes } = stateAfter(trade("listed"), credited);

            expect(finished).toMatchObject([{ result: "credited", priceCents: SALE_PRICE, profitCents: PROFIT }]);
            expect(outcomes).toMatchObject([{ result: "sold" }]);
        });

        it("Should go back on sale after a buyer gave up", () => {
            const { skins } = stateAfter(
                trade("listed"),
                trade("buyer_found"),
                trade("sale_offer_cancelled"),
                trade("listed", { at: LATER }),
            );

            expect(skins).toMatchObject([{ step: "listed" }]);
        });

        it("Should open the card of a cancelled listing again when it is listed later", () => {
            const { skins, finished } = stateAfter(trade("listing_cancelled"), trade("listed", { at: LATER }));

            expect(skins).toMatchObject([{ step: "listed" }]);
            expect(finished).toEqual([]);
        });
    });
});
