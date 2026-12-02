import type { Container } from "inversify";
import { fakeExternals } from "@/__builders__/externals.builder";
import { COMMAND_HANDLER } from "@/packages/external/di/packages.identifiers";
import {
    CSG_TRADE_TRACKING_HTTP,
    RENEW_TRACKING_HANDLER,
    TRACKING_RENEWALS,
    TRACKING_STARTUP,
    TRACKING_TOKENS,
    TRADE_TRACKING,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { CsgTradeTrackingHttpAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-trade-tracking.http.adapter";
import { RenewTradeTrackingCommandHandler } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command-handler";
import { SteamTrackingTokenAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-tracking-token.adapter";
import { TradeTrackingRenewalsTimerAdapter } from "@/contexts/delivery/infrastructure/trade-tracking/trade-tracking-renewals.timer-adapter";
import { TradeTrackingStartupController } from "@/contexts/delivery/infrastructure/controllers/trade-tracking.startup-controller";
import { CsgTradeTrackingGatewayAdapter } from "@/contexts/delivery/infrastructure/gateways/csg-trade-tracking.gateway.adapter";
import { CsgTradeTrackingGatewayDryRunAdapter } from "@/contexts/delivery/infrastructure/gateways/csg-trade-tracking.gateway.dry-run-adapter";
import { deliveryContainer, type DeliveryEnv } from "./__builders__/delivery-container.builder";

const ENVIRONMENTS: DeliveryEnv[] = ["development", "production"];
const TRACKING_GATEWAYS = [
    { nodeEnv: "development" as const, implementation: CsgTradeTrackingGatewayDryRunAdapter },
    { nodeEnv: "production" as const, implementation: CsgTradeTrackingGatewayAdapter },
];
const BINDINGS = [
    { identifier: RENEW_TRACKING_HANDLER, implementation: RenewTradeTrackingCommandHandler },
    { identifier: TRACKING_TOKENS, implementation: SteamTrackingTokenAdapter },
    { identifier: TRACKING_RENEWALS, implementation: TradeTrackingRenewalsTimerAdapter },
    { identifier: TRACKING_STARTUP, implementation: TradeTrackingStartupController },
];

let container: Container;

describe("DeliveryTradeTrackingBindings", () => {
    describe.each(ENVIRONMENTS)("in %s", (nodeEnv) => {
        beforeEach(() => {
            container = deliveryContainer(nodeEnv);
        });

        it("Should bind the csgoempire trade tracking http adapter", () => {
            const http = container.get(CSG_TRADE_TRACKING_HTTP);

            expect(http).toBeInstanceOf(CsgTradeTrackingHttpAdapter);
        });

        it.each(BINDINGS)("Should bind the $implementation.name", ({ identifier, implementation }) => {
            const bound = fakeExternals(container).get(identifier);

            expect(bound).toBeInstanceOf(implementation);
        });

        it("Should register the renewal command handler", () => {
            const handlers = fakeExternals(container).getAll(COMMAND_HANDLER);

            expect(handlers).toEqual(expect.arrayContaining([expect.any(RenewTradeTrackingCommandHandler)]));
        });
    });

    it.each(TRACKING_GATEWAYS)("Should bind the $implementation.name in $nodeEnv", ({ nodeEnv, implementation }) => {
        const gateway = fakeExternals(deliveryContainer(nodeEnv)).get(TRADE_TRACKING);

        expect(gateway).toBeInstanceOf(implementation);
    });
});
