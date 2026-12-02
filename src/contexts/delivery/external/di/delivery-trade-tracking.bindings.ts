import type { ContainerModuleLoadOptions } from "inversify";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { CsgTradeTrackingHttpAdapter } from "../http/csgoempire/csg-trade-tracking.http.adapter";
import { CSG_TRADE_TRACKING_HTTP } from "./delivery.identifiers";

export class DeliveryTradeTrackingBindings {
    static bindAll(options: ContainerModuleLoadOptions): void {
        DeliveryTradeTrackingBindings.bindExternals(options);
    }

    private static bindExternals({ bind }: ContainerModuleLoadOptions): void {
        bind(CSG_TRADE_TRACKING_HTTP)
            .toResolvedValue((client: HttpClient) => new CsgTradeTrackingHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
            .inSingletonScope();
    }
}
