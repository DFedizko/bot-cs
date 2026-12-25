import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { DisputeDeliveryCommand } from "@/contexts/delivery/application/dispute-delivery/dispute-delivery.command";
import {
    ACCEPT_OFFER_HANDLER,
    DISPUTE_DELIVERY_HANDLER,
    OFFER_ACCEPTANCE_GATEWAY,
    RECEIVED_OFFERS_GATEWAY,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { flushChecks } from "../../__builders__/tracking.builder";
import {
    acceptedOffers,
    checkOffers,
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

const STEAM_DOWN = new Error("ECONNRESET");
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

    it.each([PurchaseOutcome.COMPLETED, PurchaseOutcome.CANCELLED])(
        "Should not dispute a purchase that is %s while the bot asks steam",
        async (outcome) => {
            const answer = Promise.withResolvers<[]>();
            jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listAcceptedSince").mockReturnValue(answer.promise);
            const dispute = new DisputeDeliveryCommand(ended.tradeId);
            const disputing = container.get(DISPUTE_DELIVERY_HANDLER).handle(dispute);
            await endPurchase(container, ended, outcome);

            answer.resolve([]);
            await disputing;

            expect(await statusesOf(container, [ended])).toEqual([DeliveryStatus.AWAITING_OFFER]);
        },
    );

    it("Should leave the copy to the open purchase when the other is cancelled during its check", async () => {
        const gateway = container.get(RECEIVED_OFFERS_GATEWAY);
        const readOffers = gateway.listReceivedActive.bind(gateway);
        const listing = Promise.withResolvers<void>();
        jest.spyOn(gateway, "listReceivedActive").mockImplementationOnce(async (...args) => {
            await listing.promise;
            return readOffers(...args);
        });
        const accept = new AcceptDeliveryOfferCommand(ended.tradeId);
        const checking = container.get(ACCEPT_OFFER_HANDLER).handle(accept);
        await flushChecks();
        await endPurchase(container, ended, PurchaseOutcome.CANCELLED);
        steamOf(container).receive(offerOf(CASE, "11", "901"));

        listing.resolve();
        await checking;
        await checkOffers(container);

        expect(await acceptedOffers(container, [ended, waiting])).toEqual([undefined, "11"]);
    });

    it("Should leave the copy to the open purchase when the other is cancelled while a failed accept is looked up", async () => {
        const checkEnded = () =>
            container.get(ACCEPT_OFFER_HANDLER).handle(new AcceptDeliveryOfferCommand(ended.tradeId));
        jest.spyOn(steamOf(container), "acceptOffer").mockRejectedValueOnce(STEAM_DOWN);
        steamOf(container).receive(offerOf(CASE, "11", "901"));
        await checkEnded().catch(() => {});
        steamOf(container).settle("11", STEAM_OFFER_STATE.CANCELED);
        steamOf(container).receive(offerOf(CASE, "12", "902"));
        jest.spyOn(container.get(OFFER_ACCEPTANCE_GATEWAY), "findOutcome").mockImplementationOnce(async () => {
            await endPurchase(container, ended, PurchaseOutcome.CANCELLED);
            return undefined;
        });

        await checkEnded();
        await checkOffers(container);

        expect(await acceptedOffers(container, [ended, waiting])).toEqual([undefined, "12"]);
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
