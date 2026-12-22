import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import {
    CSG_WS_CLIENT,
    CSGOEMPIRE_HTTP_CLIENT,
} from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { CsgDepositHttp } from "../../infrastructure/http/csgoempire/csg-deposit.http";
import type { CsgDepositWsClient } from "../../infrastructure/ws/csgoempire/csg-deposit.ws-client";
import { ActiveDepositsGatewayCsgAdapter } from "../../infrastructure/gateways/active-deposits.gateway.csg-adapter";
import { OwnAccountWsClientAdapter } from "../../infrastructure/gateways/own-account.ws-client-adapter";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import type { Logger } from "@/packages/application/logger";
import { DepositStatusJournalLoggingAdapter } from "../../infrastructure/observability/deposit-status.journal.logging-adapter";
import { SaleProgressInMemory } from "../../infrastructure/stores/sale-progress.in-memory";
import { CsgDepositHttpAdapter } from "../http/csgoempire/csg-deposit.http.adapter";
import { bindListingCommands } from "./deposit-commands.bindings";
import { bindSaleSteps } from "./deposit-sale.bindings";
import { bindStatusStrategy } from "./deposit-status-strategy.bindings";
import { bindReconciler } from "./deposit-reconciler.bindings";
import { bindDepositQueries } from "./deposit-queries.bindings";
import { RawCsgEventsSinkJsonlFileAdapter } from "../capture/raw-csg-events.sink.jsonl-file-adapter";
import {
    ACTIVE_DEPOSITS_GATEWAY,
    CSG_DEPOSIT_HTTP,
    CSG_DEPOSIT_WS_CLIENT,
    OWN_ACCOUNT,
    RAW_CSG_EVENTS_SINK,
    DEPOSIT_STATUS_JOURNAL,
    SALE_PROGRESS,
} from "./deposit.identifiers";

export const RAW_CSG_CAPTURE_DIRECTORY = "captures/csgoempire";

export class DepositModule extends ContainerModule {
    constructor() {
        super((options) => DepositModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        DepositModule.bindExternals(options);
        DepositModule.bindAdapters(options);
        bindListingCommands(options);
        bindSaleSteps(options);
        bindStatusStrategy(options);
        bindReconciler(options);
        bindDepositQueries(options);
    }

    private static bindExternals({ bind }: ContainerModuleLoadOptions): void {
        bind(CSG_DEPOSIT_WS_CLIENT).toService(CSG_WS_CLIENT);
        bind(CSG_DEPOSIT_HTTP)
            .toResolvedValue((client: HttpClient) => new CsgDepositHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
            .inSingletonScope();
        bind(RAW_CSG_EVENTS_SINK)
            .toResolvedValue(() => new RawCsgEventsSinkJsonlFileAdapter(RAW_CSG_CAPTURE_DIRECTORY))
            .inSingletonScope();
    }

    private static bindAdapters({ bind }: ContainerModuleLoadOptions): void {
        bind(ACTIVE_DEPOSITS_GATEWAY)
            .toResolvedValue((http: CsgDepositHttp) => new ActiveDepositsGatewayCsgAdapter(http), [CSG_DEPOSIT_HTTP])
            .inSingletonScope();
        bind(OWN_ACCOUNT)
            .toResolvedValue((ws: CsgDepositWsClient) => new OwnAccountWsClientAdapter(ws), [CSG_DEPOSIT_WS_CLIENT])
            .inSingletonScope();
        bind(SALE_PROGRESS)
            .toResolvedValue(() => new SaleProgressInMemory())
            .inSingletonScope();
        bind(DEPOSIT_STATUS_JOURNAL)
            .toResolvedValue((logger: Logger) => new DepositStatusJournalLoggingAdapter(logger), [LOGGER])
            .inSingletonScope();
    }
}
