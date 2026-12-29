import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DELIVERY_WS_CLIENT,
    SALE_OFFER_WATCH,
    SALE_TRADE_STATUS_CONTROLLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { CheckSaleOfferCommand } from "@/contexts/delivery/application/check-sale-offer/check-sale-offer.command";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { CsgDeliveryWsClientFakeAdapter } from "../../external/ws/csgoempire/csg-delivery.ws-client.fake-adapter";
import { OTHER_DEPOSIT_ID, SALE_OFFER_ID, watchedSaleOffer } from "../../application/__mocks__/sale-offer.mock";
import {
    csgNow,
    depositIn,
    givenFollowedSale,
} from "../../application/check-sale-offer/__builders__/followed-sale.builder";
import { sentOffers } from "../../application/__builders__/delivery-scenario.builder";
import { DEPOSIT_EXPIRES_AT_SECONDS } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { moveClockTo } from "../../__builders__/tracking.builder";
import { capturedDepositStatus, tradeStatus } from "./__mocks__/trade-status.mock";

const TRADE_STATUS = "trade_status";
const CANCELED: TradeStatus = 8;
const TIMED_OUT: TradeStatus = 9;
const SENT: TradeStatus = 5;

const listenTo = async (): Promise<CsgDeliveryWsClientFakeAdapter> => {
    const wsClient = new CsgDeliveryWsClientFakeAdapter();
    container.rebind(CSG_DELIVERY_WS_CLIENT).toConstantValue(wsClient);
    await container.getAsync(SALE_TRADE_STATUS_CONTROLLER);
    return wsClient;
};

const stubDispatch = async () => jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();

let container: Container;

describe("SaleTradeStatusWsController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should check a followed sale offer at once when its deposit changes", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        const dispatchSpy = await stubDispatch();
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, CANCELED));

        expect([dispatchSpy.mock.calls, container.get(SALE_OFFER_WATCH).reportedPhaseOf(DEPOSIT_ID)?.phase]).toEqual([
            [[new CheckSaleOfferCommand(watchedSaleOffer())]],
            SaleTradePhase.CANCELLED,
        ]);
    });

    it("Should cancel our Steam offer on a pushed cancel even while the trade list still shows it waiting", async () => {
        givenFollowedSale(container);
        await container.getAsync(COMMAND_BUS);
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, TIMED_OUT));

        expect((await sentOffers(container)).find((offer) => offer.id === SALE_OFFER_ID)?.state).toBe(
            STEAM_OFFER_STATE.CANCELED,
        );
    });

    it("Should not cancel our Steam offer on a pushed status that ends nothing", async () => {
        givenFollowedSale(container);
        await container.getAsync(COMMAND_BUS);
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, SENT));

        expect((await sentOffers(container)).find((offer) => offer.id === SALE_OFFER_ID)?.state).toBe(
            STEAM_OFFER_STATE.ACTIVE,
        );
    });

    it("Should check the rest of a batch when one check fails", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer({ depositId: OTHER_DEPOSIT_ID }));
        const dispatchSpy = (await stubDispatch()).mockRejectedValueOnce(new Error("ECONNRESET"));
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, [
            ...capturedDepositStatus(DEPOSIT_ID, CANCELED),
            ...capturedDepositStatus(OTHER_DEPOSIT_ID, CANCELED),
        ]);

        expect(dispatchSpy).toHaveBeenCalledTimes(2);
    });

    it("Should remember that a live update shows the trade still active", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        await stubDispatch();
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, SENT));

        expect(container.get(SALE_OFFER_WATCH).reportedPhaseOf(DEPOSIT_ID)?.phase).toBe(SaleTradePhase.IN_PROGRESS);
    });

    it("Should learn the deadline from a live update that carries it", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        await stubDispatch();
        const wsClient = await listenTo();
        const [update] = capturedDepositStatus(DEPOSIT_ID, SENT);
        const metadata = { expires_at: DEPOSIT_EXPIRES_AT_SECONDS };
        moveClockTo(container, DEPOSIT_EXPIRES_AT_SECONDS * 1000);

        await wsClient.receive(TRADE_STATUS, [{ ...update, data: { ...update.data, metadata } }]);

        expect(container.get(SALE_OFFER_WATCH).hasDeadlinePassed(DEPOSIT_ID)).toBe(true);
    });

    it.each([undefined, 0])("Should keep the known deadline when a live update carries %s", async (expires_at) => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        container.get(SALE_OFFER_WATCH).reportDeadline(DEPOSIT_ID, DEPOSIT_EXPIRES_AT_SECONDS * 1000);
        await stubDispatch();
        const wsClient = await listenTo();
        const [update] = capturedDepositStatus(DEPOSIT_ID, SENT);

        await wsClient.receive(TRADE_STATUS, [{ ...update, data: { ...update.data, metadata: { expires_at } } }]);

        expect(container.get(SALE_OFFER_WATCH).hasDeadlinePassed(DEPOSIT_ID)).toBe(false);
    });

    it.each([
        ["Error", -1],
        ["Declined", 7],
        ["Disputed", 11],
        ["TradeReversed", 14],
    ] as const)("Should not take a %s update as a sign the trade is active", async (_name, status) => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        await stubDispatch();
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, status));

        expect(container.get(SALE_OFFER_WATCH).reportedPhaseOf(DEPOSIT_ID)).toBeUndefined();
    });

    it("Should keep a pushed end even when a late update shows the trade active", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        await stubDispatch();
        const wsClient = await listenTo();
        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, CANCELED));

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, SENT));

        expect(container.get(SALE_OFFER_WATCH).reportedPhaseOf(DEPOSIT_ID)?.phase).toBe(SaleTradePhase.CANCELLED);
    });

    it("Should ignore deposits it does not follow", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        const dispatchSpy = await stubDispatch();
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(OTHER_DEPOSIT_ID, CANCELED));

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should ignore withdrawals", async () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        const dispatchSpy = await stubDispatch();
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, tradeStatus({ id: DEPOSIT_ID }));

        expect(dispatchSpy).not.toHaveBeenCalledWith(expect.any(CheckSaleOfferCommand));
    });

    it("Should ignore a payload it cannot read", async () => {
        const dispatchSpy = await stubDispatch();
        const wsClient = await listenTo();

        await wsClient.receive(TRADE_STATUS, { unexpected: true });

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should cancel our Steam offer as soon as the marketplace cancels the trade", async () => {
        givenFollowedSale(container);
        await container.getAsync(COMMAND_BUS);
        const wsClient = await listenTo();
        csgNow(container).replaceDeposits(depositIn(CANCELED));

        await wsClient.receive(TRADE_STATUS, capturedDepositStatus(DEPOSIT_ID, CANCELED));

        expect((await sentOffers(container)).find((offer) => offer.id === SALE_OFFER_ID)?.state).toBe(
            STEAM_OFFER_STATE.CANCELED,
        );
    });
});
