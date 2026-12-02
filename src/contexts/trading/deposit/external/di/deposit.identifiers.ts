import { identifier } from "@/packages/external/di/identifier";
import type { ActiveDepositsGateway } from "../../application/active-deposits.gateway";
import type { DepositActionsGateway } from "../../application/deposit-actions.gateway";
import type { OwnAccount } from "../../application/own-account";
import type { SaleProgress } from "../../application/sale-progress";
import type { CsgDepositHttp } from "../../infrastructure/http/csgoempire/csg-deposit.http";
import type { CsgDepositWsClient } from "../../infrastructure/ws/csgoempire/csg-deposit.ws-client";
import type { RawCsgEventsSink } from "../../infrastructure/capture/raw-csg-events.sink";
import type { RawCsgEventsCaptureWsController } from "../../infrastructure/controllers/raw-csg-events-capture.ws-controller";

export const CSG_DEPOSIT_WS_CLIENT = identifier<CsgDepositWsClient>("CsgDepositWsClient");
export const RAW_CSG_EVENTS_SINK = identifier<RawCsgEventsSink>("RawCsgEventsSink");
export const RAW_CSG_CAPTURE_CONTROLLER = identifier<RawCsgEventsCaptureWsController>(
    "RawCsgEventsCaptureWsController",
);
export const CSG_DEPOSIT_HTTP = identifier<CsgDepositHttp>("CsgDepositHttp");
export const ACTIVE_DEPOSITS_GATEWAY = identifier<ActiveDepositsGateway>("ActiveDepositsGateway");
export const DEPOSIT_ACTIONS_GATEWAY = identifier<DepositActionsGateway>("DepositActionsGateway");
export const OWN_ACCOUNT = identifier<OwnAccount>("OwnAccount");
export const SALE_PROGRESS = identifier<SaleProgress>("SaleProgress");
