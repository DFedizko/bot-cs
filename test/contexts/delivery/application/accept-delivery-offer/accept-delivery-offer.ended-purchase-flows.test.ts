import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import {
    acceptedOffers,
    CASE,
    endPurchase,
    FIRST_ASSET,
    givenPurchasesSent,
    learnPurchases,
    offerOf,
    purchaseOf,
    reachDeadline,
    SECOND_ASSET,
    sendRounds,
    statusesOf,
    steamOf,
} from "../__builders__/purchase-flow.builder";

const ended = purchaseOf(CASE, FIRST_ASSET);
const waiting = purchaseOf(CASE, SECOND_ASSET);
const ownerAccepts = (assetId: string): void => {
    steamOf(container).receive(offerOf(CASE, "11", assetId));
    steamOf(container).settle("11", STEAM_OFFER_STATE.ACCEPTED);
};

let container: Container;

describe("Receiving a case after csgoempire ended another purchase of it", () => {
    beforeEach(async () => {
        container = testContainer();
        await givenPurchasesSent(container, [ended, waiting]);
        await learnPurchases(container, [ended, waiting]);
    });

    it("Should take the asset the cancelled purchase expected", async () => {
        await endPurchase(container, ended, PurchaseOutcome.CANCELLED);

        await sendRounds(container, [[offerOf(CASE, "11", FIRST_ASSET)]]);

        expect(await acceptedOffers(container, [waiting])).toEqual(["11"]);
    });

    it("Should take nothing from two copies, as only one purchase is open", async () => {
        await endPurchase(container, ended, PurchaseOutcome.CANCELLED);

        await sendRounds(container, [[offerOf(CASE, "11", "901"), offerOf(CASE, "12", "902")]]);

        expect(await acceptedOffers(container, [waiting])).toEqual([undefined]);
    });

    it.each([
        { scenario: "the exact item", assetId: FIRST_ASSET },
        { scenario: "another copy", assetId: "901" },
    ])(
        "Should dispute the one that got nothing when the owner accepted $scenario of the completed one",
        async ({ assetId }) => {
            ownerAccepts(assetId);
            await endPurchase(container, ended, PurchaseOutcome.COMPLETED);

            await reachDeadline(container);

            expect(await statusesOf(container, [waiting])).toEqual([DeliveryStatus.DISPUTED]);
        },
    );

    it("Should not dispute the one the owner accepted when the other was cancelled", async () => {
        ownerAccepts(FIRST_ASSET);
        await endPurchase(container, ended, PurchaseOutcome.CANCELLED);

        await reachDeadline(container);

        expect(await statusesOf(container, [waiting])).toEqual([DeliveryStatus.AWAITING_OFFER]);
    });

    it("Should take the asset a disputed purchase expected", async () => {
        const [disputed, late] = [purchaseOf(CASE, "201"), purchaseOf(CASE, "202")];
        await givenPurchasesSent((container = testContainer()), [disputed, late]);
        await learnPurchases(container, [disputed]);
        await reachDeadline(container);
        await learnPurchases(container, [late]);

        await sendRounds(container, [[offerOf(CASE, "11", "201")]]);

        expect(await acceptedOffers(container, [late])).toEqual(["11"]);
    });
});
