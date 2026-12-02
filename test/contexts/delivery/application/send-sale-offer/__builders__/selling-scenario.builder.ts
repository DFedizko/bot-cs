import type { Container } from "inversify";
import { CSG_DELIVERY_HTTP, STEAM_SESSIONS } from "@/contexts/delivery/external/di/delivery.identifiers";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import type { SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { SteamFakeScenario } from "@/contexts/delivery/external/steam/steam-trade-session.fake-adapter";
import { SteamSessionsFakeAdapter } from "@/contexts/delivery/external/steam/steam-sessions.fake-adapter";
import { CsgDeliveryHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-delivery.http.fake-adapter";
import { tradeDeposit } from "../../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { steamEconItem } from "../../../external/steam/__mocks__/steam-trade-offer.mock";

type SellingScenario = {
    deposits?: GetActiveTradesDeposit[];
    offers?: readonly SteamTradeOffer[];
    steam?: SteamFakeScenario;
};

export const givenSale = (container: Container, scenario: SellingScenario = {}): void => {
    container
        .rebind(CSG_DELIVERY_HTTP)
        .toConstantValue(new CsgDeliveryHttpFakeAdapter([], [], scenario.deposits ?? [tradeDeposit()]));
    container
        .rebind(STEAM_SESSIONS)
        .toConstantValue(
            new SteamSessionsFakeAdapter(scenario.offers ?? [], { inventory: [steamEconItem()], ...scenario.steam }),
        );
};
