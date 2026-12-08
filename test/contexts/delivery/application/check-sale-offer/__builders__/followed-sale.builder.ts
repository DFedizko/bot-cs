import type { Container } from "inversify";
import {
    CHECK_SALE_OFFER_HANDLER,
    CSG_DELIVERY_HTTP,
    SALE_OFFER_WATCH,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import type { CsgDeliveryHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-delivery.http.fake-adapter";
import { CheckSaleOfferCommand } from "@/contexts/delivery/application/check-sale-offer/check-sale-offer.command";
import type { WatchedSaleOffer } from "@/contexts/delivery/application/sale-offer-watch";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import {
    STEAM_OFFER_STATE,
    type SteamOfferState,
    type SteamTradeOffer,
} from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { BUYER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { tradeDeposit } from "../../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { steamEconItem, steamTradeOffer } from "../../../external/steam/__mocks__/steam-trade-offer.mock";
import { SALE_OFFER_ID, watchedSaleOffer } from "../../__mocks__/sale-offer.mock";
import { givenSale } from "../../send-sale-offer/__builders__/selling-scenario.builder";

type FollowedSale = {
    deposits?: GetActiveTradesDeposit[];
    offerState?: SteamOfferState;
    offers?: SteamTradeOffer[];
};

export const ourSaleOffer = (overrides: Partial<SteamTradeOffer> = {}): SteamTradeOffer =>
    steamTradeOffer({
        id: SALE_OFFER_ID,
        partner: BUYER_STEAM_ID,
        state: STEAM_OFFER_STATE.ACTIVE,
        isOurOffer: true,
        itemsToGive: [steamEconItem()],
        itemsToReceive: [],
        ...overrides,
    });

export const depositIn = (status: TradeStatus): GetActiveTradesDeposit => tradeDeposit({ status });

export const givenFollowedSale = (container: Container, scenario: FollowedSale = {}): void => {
    const offerState = scenario.offerState ?? STEAM_OFFER_STATE.ACTIVE;
    givenSale(container, {
        deposits: scenario.deposits,
        offers: [ourSaleOffer({ state: offerState }), ...(scenario.offers ?? [])],
    });
    container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
};

export const checkSaleOffer = (container: Container, offer: WatchedSaleOffer = watchedSaleOffer()): Promise<void> =>
    container.get(CHECK_SALE_OFFER_HANDLER).handle(new CheckSaleOfferCommand(offer));

export const isWatched = (container: Container): boolean =>
    container.get(SALE_OFFER_WATCH).find(watchedSaleOffer().depositId) !== undefined;

export const csgNow = (container: Container): CsgDeliveryHttpFakeAdapter =>
    container.get(CSG_DELIVERY_HTTP) as CsgDeliveryHttpFakeAdapter;
