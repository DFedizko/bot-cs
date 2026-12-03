import { identifier } from "@/packages/external/di/identifier";
import type { CommandBus } from "@/packages/application/command-bus";
import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { DepositStatusChange } from "../../application/track-deposit-update/deposit-status-change";
import type { TrackDepositUpdateCommandHandler } from "../../application/track-deposit-update/track-deposit-update.command-handler";
import type { AlertDepositFailureCommandHandler } from "../../application/alert-deposit-failure/alert-deposit-failure.command-handler";
import type { ListInventoryHttpController } from "../../infrastructure/controllers/list-inventory.http-controller";
import type { ListDepositsHttpController } from "../../infrastructure/controllers/list-deposits.http-controller";
import type { DepositItemsHttpController } from "../../infrastructure/controllers/deposit-items.http-controller";
import type { UpdateDepositPriceHttpController } from "../../infrastructure/controllers/update-deposit-price.http-controller";
import type { CancelDepositHttpController } from "../../infrastructure/controllers/cancel-deposit.http-controller";
import type { SellDepositNowHttpController } from "../../infrastructure/controllers/sell-deposit-now.http-controller";
import type { DepositsDao } from "../../application/list-deposits/deposits.dao";
import type { InventoryDao } from "../../application/list-inventory/inventory.dao";
import type { ListDepositsQueryHandler } from "../../application/list-deposits/list-deposits.query-handler";
import type { ListInventoryQueryHandler } from "../../application/list-inventory/list-inventory.query-handler";
import type { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";
import type { Timer } from "../../application/reconcile-deposits/timer";
import type { DepositsWsController } from "../../infrastructure/controllers/deposits.ws-controller";
import type { DepositsStartupController } from "../../infrastructure/controllers/deposits.startup-controller";
import type { AnnounceDepositCreditCommandHandler } from "../../application/announce-deposit-credit/announce-deposit-credit.command-handler";
import type { AlertDepositOutcomeCommandHandler } from "../../application/alert-deposit-outcome/alert-deposit-outcome.command-handler";
import type { EventListener } from "@/packages/application/event-listener";
import type { MarkSaleSentCommandHandler } from "../../application/mark-sale-sent/mark-sale-sent.command-handler";
import type { RetryDelay } from "../../application/mark-sale-sent/retry-delay";
import type { PublishItemSoldCommandHandler } from "../../application/publish-item-sold/publish-item-sold.command-handler";
import type { DepositItemsCommandHandler } from "../../application/deposit-items/deposit-items.command-handler";
import type { UpdateDepositPriceCommandHandler } from "../../application/update-deposit-price/update-deposit-price.command-handler";
import type { CancelDepositCommandHandler } from "../../application/cancel-deposit/cancel-deposit.command-handler";
import type { SellDepositNowCommandHandler } from "../../application/sell-deposit-now/sell-deposit-now.command-handler";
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
export const DEPOSIT_ITEMS_HANDLER = identifier<DepositItemsCommandHandler>("DepositItemsCommandHandler");
export const UPDATE_DEPOSIT_PRICE_HANDLER = identifier<UpdateDepositPriceCommandHandler>(
    "UpdateDepositPriceCommandHandler",
);
export const CANCEL_DEPOSIT_HANDLER = identifier<CancelDepositCommandHandler>("CancelDepositCommandHandler");
export const SELL_DEPOSIT_NOW_HANDLER = identifier<SellDepositNowCommandHandler>("SellDepositNowCommandHandler");
export const PUBLISH_ITEM_SOLD_HANDLER = identifier<PublishItemSoldCommandHandler>("PublishItemSoldCommandHandler");
export const MARK_SALE_SENT_HANDLER = identifier<MarkSaleSentCommandHandler>("MarkSaleSentCommandHandler");
export const RETRY_DELAY = identifier<RetryDelay>("RetryDelay");
export const ON_SALE_OFFER_SENT = identifier<EventListener>("OnSaleOfferSentMarkSent");
export const ANNOUNCE_CREDIT_HANDLER = identifier<AnnounceDepositCreditCommandHandler>(
    "AnnounceDepositCreditCommandHandler",
);
export const ALERT_DEPOSIT_OUTCOME_HANDLER = identifier<AlertDepositOutcomeCommandHandler>(
    "AlertDepositOutcomeCommandHandler",
);
export const DEPOSIT_RECONCILER = identifier<DepositReconciler>("DepositReconciler");
export const DEPOSIT_TIMER = identifier<Timer>("DepositTimer");
export const ON_ITEMS_DEPOSITED = identifier<EventListener>("OnItemsDepositedReconcile");
export const DEPOSITS_STARTUP_CONTROLLER = identifier<DepositsStartupController>("DepositsStartupController");
export const DEPOSITS_WS_CONTROLLER = identifier<DepositsWsController>("DepositsWsController");
export const DEPOSITS_DAO = identifier<DepositsDao>("DepositsDao");
export const INVENTORY_DAO = identifier<InventoryDao>("InventoryDao");
export const LIST_DEPOSITS_HANDLER = identifier<ListDepositsQueryHandler>("ListDepositsQueryHandler");
export const LIST_INVENTORY_HANDLER = identifier<ListInventoryQueryHandler>("ListInventoryQueryHandler");
export const LIST_INVENTORY_CONTROLLER = identifier<ListInventoryHttpController>("ListInventoryHttpController");
export const LIST_DEPOSITS_CONTROLLER = identifier<ListDepositsHttpController>("ListDepositsHttpController");
export const DEPOSIT_ITEMS_CONTROLLER = identifier<DepositItemsHttpController>("DepositItemsHttpController");
export const UPDATE_PRICE_CONTROLLER = identifier<UpdateDepositPriceHttpController>("UpdateDepositPriceHttpController");
export const CANCEL_DEPOSIT_CONTROLLER = identifier<CancelDepositHttpController>("CancelDepositHttpController");
export const SELL_DEPOSIT_NOW_CONTROLLER = identifier<SellDepositNowHttpController>("SellDepositNowHttpController");
export const DEPOSIT_STEP_BUS = identifier<CommandBus>("DepositStepBus");
export const DEPOSIT_STATUS_STRATEGY = identifier<StrategyContext<DepositStatusChange>>("DepositStatusStrategy");
export const CREDITED_STATUS_HANDLER = identifier<StrategyHandler<DepositStatusChange>>("CreditedStatusHandler");
export const ALERT_OUTCOME_STATUS_HANDLER =
    identifier<StrategyHandler<DepositStatusChange>>("AlertOutcomeStatusHandler");
export const NO_OP_STATUS_HANDLER = identifier<StrategyHandler<DepositStatusChange>>("NoOpStatusHandler");
export const UNKNOWN_STATUS_HANDLER = identifier<StrategyHandler<DepositStatusChange>>("UnknownStatusHandler");
export const TRACK_DEPOSIT_UPDATE_HANDLER = identifier<TrackDepositUpdateCommandHandler>(
    "TrackDepositUpdateCommandHandler",
);
export const ALERT_DEPOSIT_FAILURE_HANDLER = identifier<AlertDepositFailureCommandHandler>(
    "AlertDepositFailureCommandHandler",
);
