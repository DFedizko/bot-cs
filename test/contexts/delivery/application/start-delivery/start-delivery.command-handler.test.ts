import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { DELIVERY_REPOSITORY, START_DELIVERY_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import {
    StartDeliveryCommand,
    type StartDeliveryProps,
} from "@/contexts/delivery/application/start-delivery/start-delivery.command";
import { DeliveryStartedEvent } from "@/contexts/delivery/domain/delivery/events/delivery-started.event";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { TradeId } from "@/contexts/delivery/domain/delivery/trade-id";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import {
    ACCOUNT_ID,
    ASSET_ID,
    MARKET_NAME,
    SELLER_STEAM_ID,
    TRADE_ID,
    TRADE_OFFER_ID,
} from "../../domain/__builders__/delivery.builder";

const startDeliveryCommand = (overrides: Partial<StartDeliveryProps> = {}) =>
    new StartDeliveryCommand({
        tradeId: TRADE_ID,
        tradeOfferId: TRADE_OFFER_ID,
        accountId: ACCOUNT_ID,
        assetId: ASSET_ID,
        marketName: MARKET_NAME,
        appId: 730,
        sellerSteamId: SELLER_STEAM_ID,
        purchase: {
            depositId: BOUGHT_DEPOSIT_ID,
            priceCents: PRICE_CENTS,
            recommendedPriceCents: RECOMMENDED_CENTS,
            wearFloat: WEAR_FLOAT,
            itemDetails: itemDetails(),
            reportedAt: PURCHASED_AT,
        },
        ...overrides,
    });

const PRICE_CENTS = 1000;
const BOUGHT_DEPOSIT_ID = 900000005;
const RECOMMENDED_CENTS = 1100;
const WEAR_FLOAT = 0.2154;
const PURCHASED_AT = Date.parse("2026-12-09T10:00:00.000Z");
const publishedEvents = (publishSpy: { mock: { calls: unknown[][] } }) =>
    publishSpy.mock.calls.flatMap(([events]) => events as { name: string }[]);

let container: Container;

describe("StartDeliveryCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should start awaiting the trade offer of the bought item", async () => {
        await container.get(START_DELIVERY_HANDLER).handle(startDeliveryCommand());

        const delivery = await container.get(DELIVERY_REPOSITORY).findByTradeId(new TradeId(TRADE_ID));
        expect(delivery?.getStatus()).toBe(DeliveryStatus.AWAITING_OFFER);
    });

    it("Should publish that the delivery started", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await container.get(START_DELIVERY_HANDLER).handle(startDeliveryCommand());

        const [[event]] = publishSpy.mock.calls[0];
        expect(event).toMatchObject({
            name: DeliveryStartedEvent.EVENT_NAME,
            payload: { tradeId: TRADE_ID, accountId: ACCOUNT_ID },
        });
    });

    it("Should publish that the bot's purchase is confirmed, at the price it paid", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await container.get(START_DELIVERY_HANDLER).handle(startDeliveryCommand());

        expect(publishedEvents(publishSpy)).toContainEqual(
            expect.objectContaining({
                name: PurchaseConfirmedEvent.EVENT_NAME,
                payload: {
                    accountId: ACCOUNT_ID,
                    purchaseId: TRADE_ID,
                    depositId: BOUGHT_DEPOSIT_ID,
                    marketHashName: MARKET_NAME,
                    priceCents: PRICE_CENTS,
                    recommendedPriceCents: RECOMMENDED_CENTS,
                    wearFloat: WEAR_FLOAT,
                    itemDetails: itemDetails(),
                    reportedAt: PURCHASED_AT,
                },
            }),
        );
    });

    it("Should not publish a purchase it was not told the price of", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
        const withoutPurchase = startDeliveryCommand({ purchase: undefined });

        await container.get(START_DELIVERY_HANDLER).handle(withoutPurchase);

        expect(publishedEvents(publishSpy).map(({ name }) => name)).not.toContain(PurchaseConfirmedEvent.EVENT_NAME);
    });

    it("Should keep the delivery it already tracks", async () => {
        const handler = container.get(START_DELIVERY_HANDLER);
        await handler.handle(startDeliveryCommand());
        const saveSpy = jest.spyOn(container.get(DELIVERY_REPOSITORY), "save");

        await handler.handle(startDeliveryCommand());

        expect(saveSpy).not.toHaveBeenCalled();
    });
});
