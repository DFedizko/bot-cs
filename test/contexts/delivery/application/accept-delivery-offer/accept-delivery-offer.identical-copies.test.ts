import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import type { Delivery } from "@/contexts/delivery/domain/delivery/delivery";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { ACCEPT_OFFER_HANDLER, DELIVERY_REPOSITORY } from "@/contexts/delivery/external/di/delivery.identifiers";
import {
    ASSET_ID,
    TRADE_ID,
    awaitingDelivery,
    caseItem,
} from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID, OTHER_ASSET_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import {
    OTHER_OFFER_ID,
    steamCaseItem,
    steamEconItem,
    steamTradeOffer,
} from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { givenDelivery, steamSession } from "../__builders__/delivery-scenario.builder";

const OTHER_TRADE_ID = TRADE_ID + 1;
const THIRD_ASSET_ID = "34511548800";

const exactOffer = () => steamTradeOffer({ itemsToReceive: [steamCaseItem()] });
const copyOffer = (assetid = OTHER_ASSET_ID) =>
    steamTradeOffer({ id: OTHER_OFFER_ID, itemsToReceive: [steamCaseItem({ assetid })] });
const boughtCase = () => awaitingDelivery({ expectedItem: caseItem() });

const acceptOfferOf = (container: Container, tradeId = TRADE_ID): Promise<void> =>
    container.get(ACCEPT_OFFER_HANDLER).handle(new AcceptDeliveryOfferCommand(tradeId));

const givenAnotherCase = async (container: Container): Promise<Delivery> => {
    const another = awaitingDelivery({ tradeId: OTHER_TRADE_ID, expectedItem: caseItem(OTHER_ASSET_ID) });
    await container.get(DELIVERY_REPOSITORY).save(another);
    return another;
};

let container: Container;

describe("AcceptDeliveryOfferCommandHandler with identical copies", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should accept another copy of the bought case from the seller", async () => {
        const tracked = await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer()] });

        await acceptOfferOf(container);

        expect(tracked.toPrimitives()).toMatchObject({
            status: DeliveryStatus.OFFER_ACCEPTED,
            acceptedOfferId: OTHER_OFFER_ID,
        });
    });

    it("Should refuse another copy of a bought skin", async () => {
        const skinCopy = steamTradeOffer({ itemsToReceive: [steamEconItem({ assetid: OTHER_ASSET_ID })] });
        const tracked = await givenDelivery(container, { offers: [skinCopy] });

        await acceptOfferOf(container);

        expect(tracked.getStatus()).toBe(DeliveryStatus.AWAITING_OFFER);
    });

    it("Should prefer the exact asset over an identical copy", async () => {
        const tracked = await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer(), exactOffer()] });

        await acceptOfferOf(container);

        expect(tracked.getAcceptedOfferId()).toBe(OFFER_ID);
    });

    it("Should accept nothing when two identical copies match and none is exact", async () => {
        const offers = [copyOffer(), steamTradeOffer({ itemsToReceive: [steamCaseItem({ assetid: THIRD_ASSET_ID })] })];
        const tracked = await givenDelivery(container, { tracked: boughtCase(), offers });

        await acceptOfferOf(container);

        expect(tracked.getStatus()).toBe(DeliveryStatus.AWAITING_OFFER);
    });

    it("Should log both assets when it accepted another copy", async () => {
        await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer()] });

        await acceptOfferOf(container);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.OFFER_ACCEPTED)).toEqual([
            expect.objectContaining({
                fields: expect.objectContaining({
                    isIdenticalCopy: true,
                    receivedItem: `${OTHER_ASSET_ID}@730`,
                    expectedItem: `${ASSET_ID}@730`,
                }),
            }),
        ]);
    });

    it("Should not call the exact asset another copy", async () => {
        await givenDelivery(container, { tracked: boughtCase(), offers: [exactOffer()] });

        await acceptOfferOf(container);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.OFFER_ACCEPTED)).toEqual([
            expect.objectContaining({ fields: expect.objectContaining({ isIdenticalCopy: false }) }),
        ]);
    });

    describe("Two purchases of the same case from one seller", () => {
        it("Should give each purchase its own offer", async () => {
            const first = await givenDelivery(container, {
                tracked: boughtCase(),
                offers: [copyOffer(), exactOffer()],
                steam: { confirmationRequired: true },
            });
            const second = await givenAnotherCase(container);

            await Promise.all([acceptOfferOf(container), acceptOfferOf(container, OTHER_TRADE_ID)]);

            expect([first, second].map((purchase) => purchase.getAcceptedOfferId())).toEqual([
                OFFER_ID,
                OTHER_OFFER_ID,
            ]);
        });

        it("Should never take one offer for both purchases", async () => {
            await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer(THIRD_ASSET_ID)] });
            await givenAnotherCase(container);
            const acceptSpy = jest.spyOn(steamSession(container), "acceptOffer");

            await Promise.all([acceptOfferOf(container), acceptOfferOf(container, OTHER_TRADE_ID)]);

            expect(acceptSpy).toHaveBeenCalledTimes(1);
        });

        it("Should leave an offer to the purchase it carries the exact asset of", async () => {
            const first = await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer()] });
            const second = await givenAnotherCase(container);
            await acceptOfferOf(container);

            await acceptOfferOf(container, OTHER_TRADE_ID);

            expect([first, second].map((purchase) => purchase.getAcceptedOfferId())).toEqual([
                undefined,
                OTHER_OFFER_ID,
            ]);
        });

        it("Should log the offer it left to the other purchase", async () => {
            await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer()] });
            await givenAnotherCase(container);

            await acceptOfferOf(container);

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.OFFER_RESERVED)).toEqual([
                {
                    level: "debug",
                    event: DELIVERY_LOG_EVENTS.OFFER_RESERVED,
                    fields: { tradeId: TRADE_ID, tradeOfferId: OTHER_OFFER_ID },
                },
            ]);
        });

        it("Should leave an offer to the other purchase after steam failed the first one's accept", async () => {
            await givenDelivery(container, { tracked: boughtCase(), offers: [copyOffer(THIRD_ASSET_ID)] });
            const second = await givenAnotherCase(container);
            jest.spyOn(steamSession(container), "acceptOffer").mockRejectedValueOnce(new Error("ETIMEDOUT"));
            await acceptOfferOf(container).catch(() => {});

            await acceptOfferOf(container, OTHER_TRADE_ID);

            expect(second.getAcceptedOfferId()).toBe(OTHER_OFFER_ID);
        });
    });
});
