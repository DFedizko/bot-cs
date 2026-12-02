import type { Container } from "inversify";
import { fakeExternals } from "@/__builders__/externals.builder";
import {
    CLOCK,
    SALE_CLOCK,
    SALE_INVENTORY,
    SALE_OFFERS,
    SALE_TRADES,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { SaleTradesGatewayAdapter } from "@/contexts/delivery/infrastructure/gateways/sale-trades.gateway.adapter";
import { deliveryContainer, type DeliveryEnv } from "./__builders__/delivery-container.builder";

const ENVIRONMENTS: DeliveryEnv[] = ["development", "production"];

let container: Container;

describe.each(ENVIRONMENTS)("DeliverySaleBindings in %s", (nodeEnv) => {
    beforeEach(() => {
        container = fakeExternals(deliveryContainer(nodeEnv));
    });

    it("Should read the sale trades from csgoempire", () => {
        const gateway = container.get(SALE_TRADES);

        expect(gateway).toBeInstanceOf(SaleTradesGatewayAdapter);
    });

    it("Should read the inventory through the one steam sale offers gateway", () => {
        const inventory = container.get(SALE_INVENTORY);

        expect(inventory).toBe(container.get(SALE_OFFERS));
    });

    it("Should read the time from the delivery clock", () => {
        const clock = container.get(SALE_CLOCK);

        expect(clock).toBe(container.get(CLOCK));
    });
});
