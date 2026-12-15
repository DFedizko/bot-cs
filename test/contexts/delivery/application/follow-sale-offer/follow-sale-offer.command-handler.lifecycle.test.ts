import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    ON_ITEM_SOLD,
    ON_SALE_OFFER_SENT,
    SALE_OFFER_WATCH,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SaleResender } from "@/contexts/delivery/application/check-sale-offer/sale-resender";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { saleProps, DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { fakeClock, fakeScheduler } from "../../__builders__/tracking.builder";
import { publishedNames, steamSession } from "../__builders__/delivery-scenario.builder";
import { givenSale } from "../send-sale-offer/__builders__/selling-scenario.builder";

const FIRST_OFFER_ID = "8000000001";
const SECOND_OFFER_ID = "8000000002";
const [FIRST_DELAY_MS] = SaleResender.ATTEMPT_DELAYS_MS;

const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

const sellItem = async (): Promise<void> => {
    givenSale(container);
    await container.getAsync(COMMAND_BUS);
    const bus = container.get(ASYNC_EVENT_BUS);
    bus.addSubscribers([container.get(ON_ITEM_SOLD), container.get(ON_SALE_OFFER_SENT)]);
    await bus.publish([new ItemSoldEvent({ ...saleProps(), reportedAt: null })]);
    await settle();
};

const pass = async (): Promise<void> => {
    await fakeScheduler(container).tick();
    await settle();
};

const followedOfferId = (): string | undefined => container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)?.tradeOfferId;

let container: Container;

describe("Following a sale offer from the sale to its end", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should follow the offer it sent for the sold item", async () => {
        await sellItem();

        expect(followedOfferId()).toBe(FIRST_OFFER_ID);
    });

    it("Should announce the acceptance and go idle once the buyer accepts", async () => {
        await sellItem();
        steamSession(container).settle(FIRST_OFFER_ID, STEAM_OFFER_STATE.ACCEPTED);
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await pass();

        expect([publishedNames(publishSpy), fakeScheduler(container).activeIntervals()]).toEqual([
            [SaleOfferAcceptedEvent.EVENT_NAME],
            [],
        ]);
    });

    it("Should re-send a declined offer and follow the new one", async () => {
        await sellItem();
        steamSession(container).settle(FIRST_OFFER_ID, STEAM_OFFER_STATE.DECLINED);
        await pass();
        fakeClock(container).advance(FIRST_DELAY_MS);

        await pass();

        expect(followedOfferId()).toBe(SECOND_OFFER_ID);
    });
});
