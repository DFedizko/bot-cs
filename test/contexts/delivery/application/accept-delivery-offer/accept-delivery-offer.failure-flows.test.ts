import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { restartOf } from "../__builders__/restart.builder";
import {
    acceptedOffers,
    CASE,
    checkOffers,
    FIRST_ASSET,
    givenPurchasesSent,
    learnPurchases,
    listenToEvents,
    offerOf,
    purchaseOf,
    reachDeadline,
    SECOND_ASSET,
    sendRounds,
    SKIN,
    statusesOf,
    steamOf,
} from "../__builders__/purchase-flow.builder";

const { AWAITING_OFFER, DISPUTED, OFFER_ACCEPTED, RECEIVED } = DeliveryStatus;
const KINDS = [
    { item: CASE, assets: ["901", "902"] },
    { item: SKIN, assets: [FIRST_ASSET, SECOND_ASSET] },
];
const TIMED_OUT = new Error("ETIMEDOUT");

let container: Container;

describe.each(KINDS)("Receiving a bought $item.kind when something fails", ({ item, assets }) => {
    const purchases = [purchaseOf(item, FIRST_ASSET), purchaseOf(item, SECOND_ASSET)];
    const offers = assets.map((asset, index) => offerOf(item, `1${index + 1}`, asset));
    const [firstOffer, secondOffer] = offers;

    beforeEach(async () => {
        container = testContainer();
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);
    });

    it("Should settle both purchases when steam fails before accepting one", async () => {
        jest.spyOn(steamOf(container), "acceptOffer").mockRejectedValueOnce(TIMED_OUT);

        await sendRounds(container, [offers, [], []]);

        expect(await statusesOf(container, purchases)).toEqual([RECEIVED, RECEIVED]);
        expect(steamOf(container).getArrivedItems()).toHaveLength(purchases.length);
    });

    it("Should settle both purchases when steam accepted one but its reply was lost", async () => {
        steamOf(container).loseNextAcceptReply();

        await sendRounds(container, [[firstOffer], [secondOffer], []]);

        expect(await acceptedOffers(container, purchases)).toEqual([firstOffer.id, secondOffer.id]);
        expect(steamOf(container).getArrivedItems()).toHaveLength(purchases.length);
    });

    it("Should forget a failed offer the seller then cancelled", async () => {
        jest.spyOn(steamOf(container), "acceptOffer").mockRejectedValueOnce(TIMED_OUT);
        await sendRounds(container, [[firstOffer]]);
        steamOf(container).settle(firstOffer.id, STEAM_OFFER_STATE.CANCELED);

        await sendRounds(container, [[{ ...firstOffer, id: "21" }], []]);

        const accepted = await acceptedOffers(container, purchases);
        expect(accepted.filter((offerId) => offerId !== undefined)).toEqual(["21"]);
    });

    it("Should give the other purchase its own offer while the first waits for its confirmation", async () => {
        jest.spyOn(steamOf(container), "acceptOffer").mockResolvedValueOnce("pending");
        jest.spyOn(steamOf(container), "confirmOffer").mockRejectedValue(TIMED_OUT);
        await sendRounds(container, [[firstOffer], []]);
        const whileConfirming = await statusesOf(container, purchases);

        await sendRounds(container, [[secondOffer]]);

        expect(whileConfirming).toEqual([OFFER_ACCEPTED, AWAITING_OFFER]);
        expect(await acceptedOffers(container, purchases)).toEqual([firstOffer.id, secondOffer.id]);
    });

    it("Should dispute only the purchase that got nothing", async () => {
        await sendRounds(container, [[firstOffer]]);

        await reachDeadline(container);

        expect(await statusesOf(container, purchases)).toEqual([RECEIVED, DISPUTED]);
    });

    it("Should dispute neither purchase when both items arrived but the first reply was lost at the end", async () => {
        await sendRounds(container, [[secondOffer]]);
        steamOf(container).receive(firstOffer);
        steamOf(container).loseNextAcceptReply();

        await reachDeadline(container);

        expect(await statusesOf(container, purchases)).toEqual([RECEIVED, RECEIVED]);
    });

    describe("When the owner accepts an offer by hand", () => {
        it("Should not dispute the purchase whose exact item arrived, only the other one", async () => {
            steamOf(container).receive(offerOf(item, "11", FIRST_ASSET));
            steamOf(container).settle("11", STEAM_OFFER_STATE.ACCEPTED);

            await reachDeadline(container);

            expect(await statusesOf(container, purchases)).toEqual([AWAITING_OFFER, DISPUTED]);
        });

        it("Should still accept the other offer and dispute nothing", async () => {
            steamOf(container).receive(firstOffer);
            steamOf(container).settle(firstOffer.id, STEAM_OFFER_STATE.ACCEPTED);
            await sendRounds(container, [[secondOffer]]);

            await reachDeadline(container);

            expect(await statusesOf(container, purchases)).toEqual(
                item.commodity ? [RECEIVED, AWAITING_OFFER] : [AWAITING_OFFER, RECEIVED],
            );
        });
    });

    describe("When the bot restarts with one purchase accepted and one waiting", () => {
        const restart = async (): Promise<void> => {
            await sendRounds(container, [[offerOf(item, "11", FIRST_ASSET)]]);
            container = restartOf(container);
            await listenToEvents(container);
            await learnPurchases(container, purchases);
        };

        it("Should dispute only the one that got nothing", async () => {
            await restart();

            await reachDeadline(container);

            expect(await statusesOf(container, purchases)).toEqual([AWAITING_OFFER, DISPUTED]);
        });

        it("Should accept the other offer and dispute nothing", async () => {
            await restart();
            await sendRounds(container, [[secondOffer]]);

            await reachDeadline(container);

            expect(await statusesOf(container, purchases)).not.toContain(DISPUTED);
            expect(steamOf(container).getArrivedItems()).toHaveLength(purchases.length);
        });
    });
});

describe("A purchase whose item already arrived", () => {
    const purchase = purchaseOf(CASE, FIRST_ASSET);

    beforeEach(async () => {
        container = testContainer();
        await givenPurchasesSent(container, [purchase]);
        await learnPurchases(container, [purchase]);
        steamOf(container).receive(offerOf(CASE, "11", "901"));
        steamOf(container).settle("11", STEAM_OFFER_STATE.ACCEPTED);
    });

    it("Should say which accepted offer kept it from being disputed", async () => {
        await reachDeadline(container);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.ALREADY_ARRIVED)[0]).toMatchObject({
            level: "warn",
            fields: { tradeId: purchase.tradeId, tradeOfferId: "11" },
        });
    });

    it("Should say it only once, however many checks follow", async () => {
        await reachDeadline(container);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.ALREADY_ARRIVED)).toHaveLength(1);
    });

    it("Should not be marked as received by the bot", async () => {
        await checkOffers(container);

        expect(await statusesOf(container, [purchase])).toEqual([AWAITING_OFFER]);
    });
});
