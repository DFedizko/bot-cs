import type { Container } from "inversify";
import { fakeExternals } from "@/__builders__/externals.builder";
import { CSG_TRADES, SALE_OFFERS, STEAM_TRADE_OFFERS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SteamSaleOffersAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-sale-offers.adapter";
import { SteamTradeOffersAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-trade-offers.adapter";
import { CsgTradesGatewayAdapter } from "@/contexts/delivery/infrastructure/gateways/csg-trades.gateway.adapter";
import { deliveryContainer } from "./__builders__/delivery-container.builder";

let container: Container;

describe("DeliveryProdModule", () => {
    beforeEach(() => {
        container = fakeExternals(deliveryContainer("production"));
    });

    it("Should bind the steam gateway that really accepts offers", () => {
        const gateway = container.get(STEAM_TRADE_OFFERS);

        expect(gateway).toBeInstanceOf(SteamTradeOffersAdapter);
    });

    it("Should bind the csgoempire gateway that really marks trades", () => {
        const gateway = container.get(CSG_TRADES);

        expect(gateway).toBeInstanceOf(CsgTradesGatewayAdapter);
    });

    it("Should bind the steam gateway that really sends sale offers", () => {
        const gateway = container.get(SALE_OFFERS);

        expect(gateway).toBeInstanceOf(SteamSaleOffersAdapter);
    });
});
