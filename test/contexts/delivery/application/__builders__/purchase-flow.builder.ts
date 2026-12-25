import type { Container } from "inversify";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { EndPurchaseCommand } from "@/contexts/delivery/application/end-purchase/end-purchase.command";
import { StopDeliveryTrackingCommand } from "@/contexts/delivery/application/stop-delivery-tracking/stop-delivery-tracking.command";
import { StartDeliveryCommand } from "@/contexts/delivery/application/start-delivery/start-delivery.command";
import { TrackDeliveryCommand } from "@/contexts/delivery/application/track-delivery/track-delivery.command";
import type { Delivery } from "@/contexts/delivery/domain/delivery/delivery";
import { TradeId } from "@/contexts/delivery/domain/delivery/trade-id";
import {
    ACCOUNT_ID,
    CASE_NAME,
    MARKET_NAME,
    SELLER_STEAM_ID,
} from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    CSG_DELIVERY_HTTP,
    DELIVERY_REPOSITORY,
    END_PURCHASE_HANDLER,
    STOP_TRACKING_HANDLER,
    START_DELIVERY_HANDLER,
    STEAM_SESSIONS,
    TRACK_DELIVERY_HANDLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { CsgDeliveryHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-delivery.http.fake-adapter";
import { sentWithdrawal } from "@/contexts/delivery/external/http/csgoempire/__mocks__/trade.mock";
import { steamEconItem, steamTradeOffer } from "@/contexts/delivery/external/steam/__mocks__/steam-trade-offer.mock";
import { SteamSessionsFakeAdapter } from "@/contexts/delivery/external/steam/steam-sessions.fake-adapter";
import type { SteamFakeScenario } from "@/contexts/delivery/external/steam/steam-trade-session.fake-adapter";
import type { SteamEconItem, SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import {
    fakeClock,
    fakeScheduler,
    flushChecks,
    SECOND_ACCOUNT_ID,
    SECOND_STEAM_ACCOUNT,
    tickUntil,
} from "../../__builders__/tracking.builder";
import { STEAM_ACCOUNT_NAME, steamSession } from "./delivery-scenario.builder";

const PRICE_CENTS = 700;
const TRADE_WINDOW_MS = 1_800_000;
const STEAM_ACCOUNTS: Record<number, string> = {
    [ACCOUNT_ID]: STEAM_ACCOUNT_NAME,
    [SECOND_ACCOUNT_ID]: SECOND_STEAM_ACCOUNT,
};

export type Purchase = {
    tradeId: number;
    assetId: string;
    marketName: string;
    accountId: number;
    sellerSteamId?: string;
};
export type ItemKind = { kind: "case" | "skin"; marketName: string; commodity: boolean };

export const CASE: ItemKind = { kind: "case", marketName: CASE_NAME, commodity: true };
export const SKIN: ItemKind = { kind: "skin", marketName: MARKET_NAME, commodity: false };
export const FIRST_ASSET = "101";
export const SECOND_ASSET = "102";
export const THIRD_ASSET = "103";

export const purchaseOf = (item: ItemKind, assetId: string, overrides: Partial<Purchase> = {}): Purchase => ({
    tradeId: Number(assetId),
    assetId,
    marketName: item.marketName,
    accountId: ACCOUNT_ID,
    sellerSteamId: SELLER_STEAM_ID,
    ...overrides,
});

export const itemOf = (item: ItemKind, assetid: string, overrides: Partial<SteamEconItem> = {}): SteamEconItem =>
    steamEconItem({
        assetid,
        name: item.marketName,
        market_hash_name: item.marketName,
        commodity: item.commodity,
        ...overrides,
    });

export const offerOf = (
    item: ItemKind,
    id: string,
    assetid: string,
    overrides: Partial<SteamTradeOffer> = {},
): SteamTradeOffer => steamTradeOffer({ id, itemsToReceive: [itemOf(item, assetid)], updatedAt: null, ...overrides });

export const listenToEvents = async (container: Container): Promise<void> => {
    container.get(ASYNC_EVENT_BUS).addSubscribers(await container.getAllAsync(ASYNC_EVENT_LISTENER));
};

export const givenPurchasesSent = async (
    container: Container,
    purchases: readonly Purchase[],
    steam?: SteamFakeScenario,
): Promise<void> => {
    const withdrawals = purchases.map(({ tradeId }) => sentWithdrawal({ id: tradeId, tradeoffer_id: tradeId }));
    container.rebind(CSG_DELIVERY_HTTP).toConstantValue(new CsgDeliveryHttpFakeAdapter(withdrawals));
    container
        .rebind(STEAM_SESSIONS)
        .toConstantValue(new SteamSessionsFakeAdapter([], { ...steam, now: () => fakeClock(container).now() }));
    await listenToEvents(container);
};

const trackPurchase = async (container: Container, purchase: Purchase): Promise<void> => {
    const command = new StartDeliveryCommand({ ...purchase, tradeOfferId: purchase.tradeId, appId: CS_APP_ID });
    await container.get(START_DELIVERY_HANDLER).handle(command);
    const sentAt = fakeClock(container).now();
    await container
        .get(TRACK_DELIVERY_HANDLER)
        .handle(new TrackDeliveryCommand(purchase.tradeId, sentAt, sentAt + TRADE_WINDOW_MS));
};

export const learnPurchases = async (container: Container, purchases: readonly Purchase[]): Promise<void> => {
    await purchases.reduce(
        (previous, purchase) => previous.then(() => trackPurchase(container, purchase)),
        Promise.resolve(),
    );
    await flushChecks();
};

export const endPurchase = async (
    container: Container,
    { tradeId, accountId, marketName }: Purchase,
    outcome: PurchaseOutcome,
): Promise<void> => {
    const purchase = {
        accountId,
        purchaseId: tradeId,
        depositId: tradeId,
        marketHashName: marketName,
        valueCents: PRICE_CENTS,
        recommendedCents: null,
        wearFloat: null,
        outcome,
        boughtAt: null,
        endedAt: null,
    };
    await container.get(END_PURCHASE_HANDLER).handle(new EndPurchaseCommand(purchase, outcome));
    await container
        .get(STOP_TRACKING_HANDLER)
        .handle(new StopDeliveryTrackingCommand({ tradeId, accountId, reason: outcome }));
    await flushChecks();
};

export const steamOf = (container: Container, accountId = ACCOUNT_ID) =>
    steamSession(container, STEAM_ACCOUNTS[accountId]);

export const checkOffers = async (container: Container): Promise<void> => {
    await fakeScheduler(container).tick();
    await flushChecks();
};

export const sendRounds = (container: Container, rounds: readonly SteamTradeOffer[][]): Promise<void> =>
    rounds.reduce<Promise<void>>(async (previous, offers) => {
        await previous;
        steamOf(container).receive(...offers);
        await checkOffers(container);
    }, Promise.resolve());

export const reachDeadline = async (container: Container): Promise<void> => {
    await tickUntil(container, fakeClock(container).now() + TRADE_WINDOW_MS);
    await flushChecks();
};

const deliveriesOf = (container: Container, purchases: readonly Purchase[]): Promise<Delivery[]> =>
    Promise.all(purchases.map(({ tradeId }) => container.get(DELIVERY_REPOSITORY).getByTradeId(new TradeId(tradeId))));

export const acceptedOffers = async (container: Container, purchases: readonly Purchase[]) =>
    (await deliveriesOf(container, purchases)).map((delivery) => delivery.getAcceptedOfferId());

export const statusesOf = async (container: Container, purchases: readonly Purchase[]) =>
    (await deliveriesOf(container, purchases)).map((delivery) => delivery.getStatus());
