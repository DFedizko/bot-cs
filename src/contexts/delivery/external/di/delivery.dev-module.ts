import { ContainerModule } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import type { Logger } from "@/packages/application/logger";
import type { SteamCredentials } from "../../application/steam-credentials";
import type { CsgDeliveryHttp } from "../../infrastructure/http/csgoempire/csg-delivery.http";
import type { SteamSessions } from "../../infrastructure/steam/steam-sessions";
import { CsgTradesGatewayAdapter } from "../../infrastructure/gateways/csg-trades.gateway.adapter";
import { CsgTradesGatewayDryRunAdapter } from "../../infrastructure/gateways/csg-trades.gateway.dry-run-adapter";
import { SteamTradeOffersAdapter } from "../../infrastructure/gateways/steam-trade-offers.adapter";
import { SteamTradeOffersDryRunAdapter } from "../../infrastructure/gateways/steam-trade-offers.dry-run-adapter";
import { SteamSaleOffersDryRunAdapter } from "../../infrastructure/gateways/steam-sale-offers.dry-run-adapter";
import { SteamSaleOffersAdapter } from "../../infrastructure/gateways/steam-sale-offers.adapter";
import { CsgTradeTrackingGatewayAdapter } from "../../infrastructure/gateways/csg-trade-tracking.gateway.adapter";
import { CsgTradeTrackingGatewayDryRunAdapter } from "../../infrastructure/gateways/csg-trade-tracking.gateway.dry-run-adapter";
import type { CsgTradeTrackingHttp } from "../../infrastructure/http/csgoempire/csg-trade-tracking.http";
import type { Clock } from "../../infrastructure/tracking/clock";
import {
    SALE_OFFERS,
    CSG_DELIVERY_HTTP,
    CSG_TRADES,
    CSG_TRADE_TRACKING_HTTP,
    CLOCK,
    TRADE_TRACKING,
    STEAM_CREDENTIALS,
    STEAM_SESSIONS,
    STEAM_TRADE_OFFERS,
} from "./delivery.identifiers";

export class DeliveryDevModule extends ContainerModule {
    constructor() {
        super(({ bind }) => {
            bind(STEAM_TRADE_OFFERS)
                .toResolvedValue(DeliveryDevModule.createSteamOffers, [STEAM_SESSIONS, STEAM_CREDENTIALS, LOGGER])
                .inSingletonScope();
            bind(SALE_OFFERS)
                .toResolvedValue(DeliveryDevModule.createSaleOffers, [STEAM_SESSIONS, STEAM_CREDENTIALS, LOGGER])
                .inSingletonScope();
            bind(CSG_TRADES)
                .toResolvedValue(DeliveryDevModule.createCsgTrades, [CSG_DELIVERY_HTTP, LOGGER])
                .inSingletonScope();
            bind(TRADE_TRACKING)
                .toResolvedValue(DeliveryDevModule.createTradeTracking, [CSG_TRADE_TRACKING_HTTP, CLOCK, LOGGER])
                .inSingletonScope();
        });
    }

    private static createSteamOffers(
        sessions: SteamSessions,
        credentials: SteamCredentials,
        logger: Logger,
    ): SteamTradeOffersDryRunAdapter {
        return new SteamTradeOffersDryRunAdapter(new SteamTradeOffersAdapter(sessions, credentials), logger);
    }

    private static createSaleOffers(
        sessions: SteamSessions,
        credentials: SteamCredentials,
        logger: Logger,
    ): SteamSaleOffersDryRunAdapter {
        return new SteamSaleOffersDryRunAdapter(new SteamSaleOffersAdapter(sessions, credentials), logger);
    }

    private static createCsgTrades(http: CsgDeliveryHttp, logger: Logger): CsgTradesGatewayDryRunAdapter {
        return new CsgTradesGatewayDryRunAdapter(new CsgTradesGatewayAdapter(http), logger);
    }

    private static createTradeTracking(
        http: CsgTradeTrackingHttp,
        clock: Clock,
        logger: Logger,
    ): CsgTradeTrackingGatewayDryRunAdapter {
        return new CsgTradeTrackingGatewayDryRunAdapter(new CsgTradeTrackingGatewayAdapter(http), clock, logger);
    }
}
