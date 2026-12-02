import type { Container } from "inversify";
import { fakeExternals } from "@/__builders__/externals.builder";
import { CSG_TRADES, SALE_OFFERS, STEAM_TRADE_OFFERS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SteamSaleOffersDryRunAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-sale-offers.dry-run-adapter";
import { SteamTradeOffersDryRunAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-trade-offers.dry-run-adapter";
import { CsgTradesGatewayDryRunAdapter } from "@/contexts/delivery/infrastructure/gateways/csg-trades.gateway.dry-run-adapter";
import { deliveryContainer } from "./__builders__/delivery-container.builder";

let container: Container;

describe("DeliveryDevModule", () => {
    beforeEach(() => {
        container = fakeExternals(deliveryContainer("development"));
    });

    it("Should bind the dry-run steam gateway", () => {
        const gateway = container.get(STEAM_TRADE_OFFERS);

        expect(gateway).toBeInstanceOf(SteamTradeOffersDryRunAdapter);
    });

    it("Should bind the dry-run csgoempire gateway", () => {
        const gateway = container.get(CSG_TRADES);

        expect(gateway).toBeInstanceOf(CsgTradesGatewayDryRunAdapter);
    });

    it("Should bind the dry-run steam sale offers gateway", () => {
        const gateway = container.get(SALE_OFFERS);

        expect(gateway).toBeInstanceOf(SteamSaleOffersDryRunAdapter);
    });
});
