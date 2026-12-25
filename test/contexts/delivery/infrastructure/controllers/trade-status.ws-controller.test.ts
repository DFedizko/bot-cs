import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import {
    CSG_DELIVERY_WS_CLIENT,
    DELIVERY_REPOSITORY,
    DELIVERY_TRACKERS,
    STEAM_SESSIONS,
    TRADE_STATUS_CONTROLLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import type { DecimalCoins } from "@/contexts/delivery/infrastructure/http/csgoempire/types/decimal-coins";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { TradeId } from "@/contexts/delivery/domain/delivery/trade-id";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import {
    ACCOUNT_ID,
    ASSET_ID,
    MARKET_NAME,
    SELLER_STEAM_ID,
    TRADE_ID,
    TRADE_OFFER_ID,
} from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { SteamSessionsFakeAdapter } from "../../external/steam/steam-sessions.fake-adapter";
import { CsgDeliveryWsClientFakeAdapter } from "../../external/ws/csgoempire/csg-delivery.ws-client.fake-adapter";
import {
    CASE_NAME,
    caseItem,
    DEPOSIT_ID,
    SUGGESTED_CENTS,
    tradeWithdrawal,
} from "../../external/http/csgoempire/__mocks__/trade-withdrawal.mock";
import { disputeTimes, fakeScheduler, flushChecks, moveClockTo, tickUntil } from "../../__builders__/tracking.builder";
import { depositStatus, SENDING, TERMINAL_STATUSES, tradeStatus } from "./__mocks__/trade-status.mock";

const TRADE_STATUS = "trade_status";
const SENT_AT = "2026-11-21 10:15:30";
const SENT_AT_UTC = "2026-11-21T10:15:30Z";
const PURCHASED_AT_UTC = "2025-02-25T01:01:01Z";
const MS_IN_SECOND = 1000;
const UNSENT_TRADE = {
    updatedAt: "2026-12-22 13:04:03",
    sentAt: Date.parse("2026-12-22T13:04:03Z"),
    expiresAt: Date.parse("2026-12-22T13:35:07Z"),
    disputedAt: "2026-12-22T13:30:18.000Z",
};
const PRODUCTION_PRICES = [
    { coins: 3.28 as DecimalCoins, paidCents: 327, cents: 328 },
    { coins: 44.3 as DecimalCoins, paidCents: 4024, cents: 4430 },
    { coins: 1325 as DecimalCoins, paidCents: 1236, cents: null },
];

const listenTo = async (container: Container): Promise<CsgDeliveryWsClientFakeAdapter> => {
    const wsClient = new CsgDeliveryWsClientFakeAdapter();
    container.rebind(CSG_DELIVERY_WS_CLIENT).toConstantValue(wsClient);
    await container.getAsync(TRADE_STATUS_CONTROLLER);
    return wsClient;
};

const findDelivery = (container: Container) => container.get(DELIVERY_REPOSITORY).findByTradeId(new TradeId(TRADE_ID));

let container: Container;

describe("TradeStatusWsController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("when a withdrawal was sent", () => {
        it("Should start the delivery of the bought item", async () => {
            const wsClient = await listenTo(container);

            await wsClient.receive(TRADE_STATUS, tradeStatus());

            expect((await findDelivery(container))?.toPrimitives()).toMatchObject({
                tradeId: TRADE_ID,
                tradeOfferId: TRADE_OFFER_ID,
                accountId: ACCOUNT_ID,
                expectedItem: { assetId: ASSET_ID, marketName: MARKET_NAME, appId: CS_APP_ID },
                sellerSteamId: SELLER_STEAM_ID,
                status: DeliveryStatus.AWAITING_OFFER,
            });
        });

        it("Should confirm the purchase at the recommended price converted from coins to coin cents", async () => {
            const wsClient = await listenTo(container);
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await wsClient.receive(TRADE_STATUS, tradeStatus());

            const withdrawal = tradeWithdrawal();
            expect(publishSpy.mock.calls.flatMap(([events]) => events)).toContainEqual(
                expect.objectContaining({
                    name: PurchaseConfirmedEvent.EVENT_NAME,
                    payload: expect.objectContaining({
                        priceCents: withdrawal.total_value,
                        recommendedPriceCents: SUGGESTED_CENTS,
                        wearFloat: withdrawal.item.wear,
                        reportedAt: Date.parse(PURCHASED_AT_UTC),
                    }),
                }),
            );
        });

        it("Should confirm the purchase of a case without a float, never a zero", async () => {
            const wsClient = await listenTo(container);
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await wsClient.receive(TRADE_STATUS, tradeStatus({ item: caseItem() }));

            expect(publishSpy.mock.calls.flatMap(([events]) => events)).toContainEqual(
                expect.objectContaining({
                    payload: expect.objectContaining({ marketHashName: CASE_NAME, wearFloat: null }),
                }),
            );
        });

        it.each(PRODUCTION_PRICES)("Should translate $coins coins for an item paid $paidCents cents", async (price) => {
            const wsClient = await listenTo(container);
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
            const { item } = tradeWithdrawal();
            const { coins, paidCents, cents } = price;

            await wsClient.receive(
                TRADE_STATUS,
                tradeStatus({ total_value: paidCents, item: { ...item, suggested_price: coins } }),
            );

            expect(publishSpy.mock.calls.flatMap(([events]) => events)).toContainEqual(
                expect.objectContaining({ payload: expect.objectContaining({ recommendedPriceCents: cents }) }),
            );
        });

        it("Should confirm the purchase of the deposit csgoempire names as its item", async () => {
            const wsClient = await listenTo(container);
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await wsClient.receive(TRADE_STATUS, tradeStatus());

            expect(publishSpy.mock.calls.flatMap(([events]) => events)).toContainEqual(
                expect.objectContaining({ payload: expect.objectContaining({ depositId: DEPOSIT_ID }) }),
            );
        });

        it("Should start the delivery even when csgoempire sends no recommended price", async () => {
            const wsClient = await listenTo(container);
            const { item } = tradeWithdrawal();
            const missing = { ...item, suggested_price: null as unknown as DecimalCoins };

            await wsClient.receive(TRADE_STATUS, tradeStatus({ item: missing }));

            expect((await findDelivery(container))?.getStatus()).toBe(DeliveryStatus.AWAITING_OFFER);
        });

        it("Should start tracking its offer", async () => {
            const wsClient = await listenTo(container);

            await wsClient.receive(TRADE_STATUS, tradeStatus());

            expect(fakeScheduler(container).activeIntervals()).toHaveLength(1);
        });

        it("Should count the max wait from when csgoempire sent the trade", async () => {
            const wsClient = await listenTo(container);
            const trackSpy = jest.spyOn(container.get(DELIVERY_TRACKERS), "track");

            await wsClient.receive(TRADE_STATUS, tradeStatus({ updated_at: SENT_AT }));

            expect(trackSpy).toHaveBeenCalledWith(expect.objectContaining({ sentAt: Date.parse(SENT_AT_UTC) }));
        });

        it.each([
            { reported: 1_794_528_776, expiresAt: 1_794_528_776_000 },
            { reported: 0, expiresAt: undefined },
            { reported: undefined, expiresAt: undefined },
        ])("Should track it until $expiresAt when csgoempire says $reported", async ({ reported, expiresAt }) => {
            const wsClient = await listenTo(container);
            const trackSpy = jest.spyOn(container.get(DELIVERY_TRACKERS), "track");
            const metadata = { ...tradeWithdrawal().metadata, expires_at: reported as number };

            await wsClient.receive(TRADE_STATUS, tradeStatus({ metadata }));

            expect(trackSpy.mock.calls[0][0].expiresAt).toBe(expiresAt);
        });

        it("Should dispute the unsent trade of 2026-12-22 before csgoempire closes it", async () => {
            container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsFakeAdapter([]));
            const wsClient = await listenTo(container);
            const disputes = disputeTimes(container);
            const metadata = { ...tradeWithdrawal().metadata, expires_at: UNSENT_TRADE.expiresAt / MS_IN_SECOND };
            moveClockTo(container, UNSENT_TRADE.sentAt);
            await wsClient.receive(TRADE_STATUS, tradeStatus({ updated_at: UNSENT_TRADE.updatedAt, metadata }));

            await tickUntil(container, UNSENT_TRADE.expiresAt);

            expect(disputes.map((time) => new Date(time).toISOString())).toEqual([UNSENT_TRADE.disputedAt]);
        });

        it("Should start one delivery and one tracker when the status arrives twice", async () => {
            const wsClient = await listenTo(container);
            await wsClient.receive(TRADE_STATUS, tradeStatus());
            await flushChecks();
            const saveSpy = jest.spyOn(container.get(DELIVERY_REPOSITORY), "save");

            await wsClient.receive(TRADE_STATUS, tradeStatus());

            expect([saveSpy.mock.calls.length, fakeScheduler(container).activeIntervals().length]).toEqual([0, 1]);
        });

        it("Should not expect a seller when csgoempire names no partner", async () => {
            const wsClient = await listenTo(container);
            const { metadata } = tradeWithdrawal();

            await wsClient.receive(TRADE_STATUS, tradeStatus({ metadata: { ...metadata, partner: undefined } }));

            expect((await findDelivery(container))?.getSellerSteamId()).toBeUndefined();
        });

        it("Should not track a withdrawal whose asset is unknown, so nothing is accepted blindly", async () => {
            const wsClient = await listenTo(container);
            const { item } = tradeWithdrawal();

            await wsClient.receive(TRADE_STATUS, tradeStatus({ item: { ...item, asset_id: undefined } }));

            expect([await findDelivery(container), fakeScheduler(container).activeIntervals()]).toEqual([
                undefined,
                [],
            ]);
        });
    });

    it.each(TERMINAL_STATUSES)("Should stop tracking when the trade is $status_message", async (terminal) => {
        const wsClient = await listenTo(container);
        await wsClient.receive(TRADE_STATUS, tradeStatus());

        await wsClient.receive(TRADE_STATUS, tradeStatus(terminal));

        expect(fakeScheduler(container).activeIntervals()).toEqual([]);
    });

    it("Should ignore a withdrawal still being sent", async () => {
        const wsClient = await listenTo(container);

        await wsClient.receive(TRADE_STATUS, tradeStatus(SENDING));

        expect(await findDelivery(container)).toBeUndefined();
    });

    it("Should ignore deposits", async () => {
        const wsClient = await listenTo(container);

        await wsClient.receive(TRADE_STATUS, depositStatus());

        expect(await findDelivery(container)).toBeUndefined();
    });

    it("Should log a status it could not handle instead of crashing the socket", async () => {
        const wsClient = await listenTo(container);

        await wsClient.receive(TRADE_STATUS, tradeStatus({ tradeoffer_id: -1 }));

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.TRADE_UNHANDLED)).toEqual([
            expect.objectContaining({ level: "error", fields: expect.objectContaining({ tradeId: TRADE_ID }) }),
        ]);
    });
});
