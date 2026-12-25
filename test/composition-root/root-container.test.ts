import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import type { AuctionGatewayLoggingDecorator } from "@/contexts/trading/bidding/infrastructure/gateways/auction.gateway.logging-decorator";
import type { Container } from "inversify";
import { RootContainer } from "@/composition-root/root-container";
import { testContainer } from "@/__builders__/test-container.builder";
import type { LogFields } from "@/packages/application/logger";
import { evaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/__mocks__/evaluate-item.command.mock";
import { fakeExternals } from "@/__builders__/externals.builder";
import {
    COMMAND_BUS,
    LOG_CONTEXT,
    ENV,
    EVENT_LISTENER,
    HTTP_CONTROLLER,
    HTTP_SERVER,
} from "@/packages/external/di/packages.identifiers";
import { HttpServerAuthenticationDecorator } from "@/packages/infrastructure/http/http-server.authentication-decorator";
import { INIT_CSG_SESSION, SOCKET_METADATA } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import {
    ADD_WANTED_ITEM_CONTROLLER,
    AUCTION_GATEWAY,
    EDIT_WANTED_ITEM_CONTROLLER,
    NEW_ITEM_CONTROLLER,
    ON_APPROVED_IN_AUCTION,
    ON_APPROVED_OFF_AUCTION,
    ON_BID_PLACED,
    ON_ITEM_WITHDRAWN,
    ON_OUTBID,
    REMOVE_WANTED_ITEM_CONTROLLER,
    EVALUATE_ITEM_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { AddWantedItemHttpController } from "@/contexts/trading/bidding/infrastructure/controllers/add-wanted-item.http-controller";
import { EditWantedItemHttpController } from "@/contexts/trading/bidding/infrastructure/controllers/edit-wanted-item.http-controller";
import { RemoveWantedItemHttpController } from "@/contexts/trading/bidding/infrastructure/controllers/remove-wanted-item.http-controller";
import { ApiReferenceHttpController } from "@/packages/infrastructure/http/docs/api-reference.http-controller";
import { CommandBusLogContextDecorator } from "@/packages/infrastructure/command-bus/command-bus.log-context-decorator";
import { InitCsgSessionWsController } from "@/contexts/trading/shared/infrastructure/controllers/init-csg-session.ws-controller";
import { NewItemWsController } from "@/contexts/trading/bidding/infrastructure/controllers/new-item.ws-controller";
import { AuctionGatewayDryRunAdapter } from "@/contexts/trading/bidding/infrastructure/gateways/auction.gateway.dry-run-adapter";
import { AuctionGatewayCsgoempireAdapter } from "@/contexts/trading/bidding/infrastructure/gateways/auction.gateway.csgoempire-adapter";
import { getSktMetafakeResponse } from "@/contexts/trading/shared/external/csgoempire/http/socket-metadata.http.fake-adapter";

import {
    ACCEPT_OFFER_HANDLER,
    CSG_TRADES,
    STEAM_TRADE_OFFERS,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { AcceptDeliveryOfferCommandHandler } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command-handler";
import { SteamTradeOffersDryRunAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-trade-offers.dry-run-adapter";
import { SteamTradeOffersAdapter } from "@/contexts/delivery/infrastructure/gateways/steam-trade-offers.adapter";
import { CsgTradesGatewayDryRunAdapter } from "@/contexts/delivery/infrastructure/gateways/csg-trades.gateway.dry-run-adapter";
import { CsgTradesGatewayAdapter } from "@/contexts/delivery/infrastructure/gateways/csg-trades.gateway.adapter";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const IN_MEMORY_DATABASE = ":memory:";
const AUCTION_GATEWAYS = [
    {
        nodeEnv: "development",
        gateway: AuctionGatewayDryRunAdapter,
        steamOffers: SteamTradeOffersDryRunAdapter,
        csgTrades: CsgTradesGatewayDryRunAdapter,
    },
    {
        nodeEnv: "test",
        gateway: AuctionGatewayDryRunAdapter,
        steamOffers: SteamTradeOffersDryRunAdapter,
        csgTrades: CsgTradesGatewayDryRunAdapter,
    },
    {
        nodeEnv: "production",
        gateway: AuctionGatewayCsgoempireAdapter,
        steamOffers: SteamTradeOffersAdapter,
        csgTrades: CsgTradesGatewayAdapter,
    },
] as const satisfies {
    nodeEnv: AppEnv["NODE_ENV"];
    gateway: unknown;
    steamOffers: unknown;
    csgTrades: unknown;
}[];
const API_DOCS_SERVED = [
    { nodeEnv: "development", served: true },
    { nodeEnv: "test", served: true },
    { nodeEnv: "production", served: false },
] as const satisfies { nodeEnv: AppEnv["NODE_ENV"]; served: boolean }[];
const HTTP_CONTROLLERS = [
    { identifier: ADD_WANTED_ITEM_CONTROLLER, implementation: AddWantedItemHttpController },
    { identifier: EDIT_WANTED_ITEM_CONTROLLER, implementation: EditWantedItemHttpController },
    { identifier: REMOVE_WANTED_ITEM_CONTROLLER, implementation: RemoveWantedItemHttpController },
];

let container: Container;

describe.each([...AUCTION_GATEWAYS])("RootContainer in $nodeEnv", ({ nodeEnv, gateway, steamOffers, csgTrades }) => {
    beforeEach(() => {
        container = fakeExternals(
            new RootContainer({
                NODE_ENV: nodeEnv,
                CSGOEMPIRE_API_KEY: API_KEY,
                HTTP_PORT: ANY_FREE_PORT,
                DATABASE_PATH: IN_MEMORY_DATABASE,
                ...AUTH_ENV,
            }),
        );
    });

    it("Should bind the validated enviroment", () => {
        const env = container.get(ENV);

        expect(env).toEqual({
            NODE_ENV: nodeEnv,
            CSGOEMPIRE_API_KEY: API_KEY,
            HTTP_PORT: ANY_FREE_PORT,
            DATABASE_PATH: IN_MEMORY_DATABASE,
            ...AUTH_ENV,
        });
    });

    it("Should resolve the command bus", async () => {
        const commandBus = await container.getAsync(COMMAND_BUS);

        expect(commandBus).toBeInstanceOf(CommandBusLogContextDecorator);
    });

    it("Should resolve the http server that closes its routes", async () => {
        const httpServer = await container.getAsync(HTTP_SERVER);

        expect(httpServer).toBeInstanceOf(HttpServerAuthenticationDecorator);
    });

    it("Should resolve the socket metadata", async () => {
        const metadata = await container.getAsync(SOCKET_METADATA);

        expect(metadata).toEqual(getSktMetafakeResponse);
    });

    it("Should resolve the csgoempire session controller", async () => {
        const controller = await container.getAsync(INIT_CSG_SESSION);

        expect(controller).toBeInstanceOf(InitCsgSessionWsController);
    });

    it("Should resolve the new item controller", async () => {
        const controller = await container.getAsync(NEW_ITEM_CONTROLLER);

        expect(controller).toBeInstanceOf(NewItemWsController);
    });

    it.each(HTTP_CONTROLLERS)("Should resolve the $implementation.name", async ({ identifier, implementation }) => {
        const controller = await container.getAsync(identifier);

        expect(controller).toBeInstanceOf(implementation);
    });

    it("Should resolve the auction gateway of the enviroment", async () => {
        const auctionGateway = await container.getAsync(AUCTION_GATEWAY);

        expect((auctionGateway as AuctionGatewayLoggingDecorator).gateway).toBeInstanceOf(gateway);
    });

    it("Should subscribe the bidding chain to the core event bus", async () => {
        const listeners = await container.getAllAsync(EVENT_LISTENER, { optional: true });

        expect(listeners).toEqual(
            expect.arrayContaining([
                await container.getAsync(ON_APPROVED_IN_AUCTION),
                await container.getAsync(ON_OUTBID),
                await container.getAsync(ON_APPROVED_OFF_AUCTION),
                await container.getAsync(ON_BID_PLACED),
                await container.getAsync(ON_ITEM_WITHDRAWN),
            ]),
        );
    });

    it("Should resolve the delivery offer handler", async () => {
        const handler = await container.getAsync(ACCEPT_OFFER_HANDLER);

        expect(handler).toBeInstanceOf(AcceptDeliveryOfferCommandHandler);
    });

    it("Should resolve the steam offers gateway of the enviroment", async () => {
        const steamOffersGateway = await container.getAsync(STEAM_TRADE_OFFERS);

        expect(steamOffersGateway).toBeInstanceOf(steamOffers);
    });

    it("Should resolve the csgoempire trades gateway of the enviroment", async () => {
        const tradesGateway = await container.getAsync(CSG_TRADES);

        expect(tradesGateway).toBeInstanceOf(csgTrades);
    });
});

describe.each([...API_DOCS_SERVED])("RootContainer api docs in $nodeEnv", ({ nodeEnv, served }) => {
    it(`Should ${served ? "" : "not "}serve the api reference`, async () => {
        const root = fakeExternals(
            new RootContainer({
                NODE_ENV: nodeEnv,
                CSGOEMPIRE_API_KEY: API_KEY,
                HTTP_PORT: ANY_FREE_PORT,
                DATABASE_PATH: IN_MEMORY_DATABASE,
                ...AUTH_ENV,
            }),
        );

        const controllers = await root.getAllAsync(HTTP_CONTROLLER);

        expect(controllers.some((controller) => controller instanceof ApiReferenceHttpController)).toBe(served);
    });
});

describe("RootContainer log correlation", () => {
    it("Should keep the account and deposit of a dispatched command in the log context", async () => {
        const root = testContainer();
        const seen: LogFields[] = [];
        jest.spyOn(root.get(EVALUATE_ITEM_HANDLER), "handle").mockImplementation(async () => {
            seen.push(root.get(LOG_CONTEXT).fields());
        });

        await root.get(COMMAND_BUS).dispatch(evaluateItemCommand());

        expect(seen[0]).toMatchObject({
            accountId: evaluateItemCommand().accountId,
            depositId: evaluateItemCommand().itemId,
        });
    });
});
