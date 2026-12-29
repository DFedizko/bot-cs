import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { activityAfter } from "../__builders__/activity.builder";
import { LATER, sale } from "../__builders__/commands.builder";

const SALE_PRICE = 1_500;

let container: Container;

describe("RecordSaleStepCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should say until when the coins are held", async () => {
        const { skins } = await activityAfter(
            container,
            sale("listed"),
            sale("buyer_found"),
            sale("held", { until: LATER }),
        );

        expect(skins).toMatchObject([{ stage: "selling", step: "held", until: LATER }]);
    });

    it("Should stay at the hold when the accepted offer is told late", async () => {
        const { skins } = await activityAfter(
            container,
            sale("listed"),
            sale("held"),
            sale("sale_accepted", { at: LATER }),
        );

        expect(skins).toMatchObject([{ step: "held" }]);
    });

    it("Should finish the sale when the coins arrive", async () => {
        const credited = sale("credited", { priceCents: SALE_PRICE });

        const { finished, outcomes } = await activityAfter(container, sale("listed"), credited);

        expect(finished).toMatchObject([{ result: "credited", priceCents: SALE_PRICE }]);
        expect(outcomes).toMatchObject([{ result: "sold" }]);
    });

    it("Should go back on sale after a buyer gave up", async () => {
        const { skins } = await activityAfter(
            container,
            sale("listed"),
            sale("buyer_found"),
            sale("sale_offer_cancelled"),
            sale("listed", { at: LATER }),
        );

        expect(skins).toMatchObject([{ step: "listed" }]);
    });

    it("Should open the card of a cancelled listing again when it is listed later", async () => {
        const { skins, finished } = await activityAfter(
            container,
            sale("listing_cancelled"),
            sale("listed", { at: LATER }),
        );

        expect(skins).toMatchObject([{ step: "listed" }]);
        expect(finished).toEqual([]);
    });
});
