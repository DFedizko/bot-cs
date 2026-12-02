import { ContainerModule } from "inversify";
import type { SteamCredentials } from "../../application/steam-credentials";
import type { CsgDeliveryHttp } from "../../infrastructure/http/csgoempire/csg-delivery.http";
import type { SteamSessions } from "../../infrastructure/steam/steam-sessions";
import { CsgTradesGatewayAdapter } from "../../infrastructure/gateways/csg-trades.gateway.adapter";
import { SteamTradeOffersAdapter } from "../../infrastructure/gateways/steam-trade-offers.adapter";
import { SteamSaleOffersAdapter } from "../../infrastructure/gateways/steam-sale-offers.adapter";
import { CsgTradeTrackingGatewayAdapter } from "../../infrastructure/gateways/csg-trade-tracking.gateway.adapter";
import type { CsgTradeTrackingHttp } from "../../infrastructure/http/csgoempire/csg-trade-tracking.http";
import {
    SALE_OFFERS,
    CSG_DELIVERY_HTTP,
    CSG_TRADES,
    CSG_TRADE_TRACKING_HTTP,
    TRADE_TRACKING,
    STEAM_CREDENTIALS,
    STEAM_SESSIONS,
    STEAM_TRADE_OFFERS,
} from "./delivery.identifiers";

export class DeliveryProdModule extends ContainerModule {
    constructor() {
        super(({ bind }) => {
            bind(STEAM_TRADE_OFFERS)
                .toResolvedValue(
                    (sessions: SteamSessions, credentials: SteamCredentials) =>
                        new SteamTradeOffersAdapter(sessions, credentials),
                    [STEAM_SESSIONS, STEAM_CREDENTIALS],
                )
                .inSingletonScope();
            bind(SALE_OFFERS)
                .toResolvedValue(
                    (sessions: SteamSessions, credentials: SteamCredentials) =>
                        new SteamSaleOffersAdapter(sessions, credentials),
                    [STEAM_SESSIONS, STEAM_CREDENTIALS],
                )
                .inSingletonScope();
            bind(CSG_TRADES)
                .toResolvedValue((http: CsgDeliveryHttp) => new CsgTradesGatewayAdapter(http), [CSG_DELIVERY_HTTP])
                .inSingletonScope();
            bind(TRADE_TRACKING)
                .toResolvedValue(
                    (http: CsgTradeTrackingHttp) => new CsgTradeTrackingGatewayAdapter(http),
                    [CSG_TRADE_TRACKING_HTTP],
                )
                .inSingletonScope();
        });
    }
}
