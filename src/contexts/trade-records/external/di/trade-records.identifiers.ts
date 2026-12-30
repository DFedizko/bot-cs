import type { PurchaseRecordOpener } from "../../application/record-purchase/purchase-record.opener";
import type { RecordPurchaseCancellationCommand } from "../../application/record-purchase-cancellation/record-purchase-cancellation.command";
import type { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import type { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import type { EventListener } from "@/packages/application/event-listener";
import { identifier } from "@/packages/external/di/identifier";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { RecordPurchaseCommand } from "../../application/record-purchase/record-purchase.command";
import type { RecordPurchaseReversalCommand } from "../../application/record-purchase-reversal/record-purchase-reversal.command";
import type { RecordAboveReferenceCommand } from "../../application/record-above-reference/record-above-reference.command";
import type { RecordInspectionCommand } from "../../application/record-inspection/record-inspection.command";
import type { TradeLockEndAnnouncer } from "../../application/end-trade-lock/trade-lock-end.announcer";
import type { RecordReceiptCommand } from "../../application/record-receipt/record-receipt.command";
import type { RecordTradeLockEndCommand } from "../../application/record-trade-lock-end/record-trade-lock-end.command";
import type { EndTradeLockCommand } from "../../application/end-trade-lock/end-trade-lock.command";
import type { RecordListingCommand } from "../../application/record-listing/record-listing.command";
import type { RecordSaleCommand } from "../../application/record-sale/record-sale.command";
import type { RecordDeliveryCommand } from "../../application/record-delivery/record-delivery.command";
import type { RecordReversalWindowCommand } from "../../application/record-reversal-window/record-reversal-window.command";
import type { RecordCreditCommand } from "../../application/record-credit/record-credit.command";
import type { RecordDepositEndingCommand } from "../../application/record-deposit-ending/record-deposit-ending.command";
import type { RecordPurchaseAttemptCommand } from "../../application/record-purchase-attempt/record-purchase-attempt.command";
import type { PurchaseAttemptsDao } from "../../application/purchase-attempts.dao";
import type { SetCostCommand } from "../../application/set-cost/set-cost.command";
import type { WriteNotesCommand } from "../../application/write-notes/write-notes.command";
import type { CsgTradeHistoryHttp } from "../../infrastructure/http/csgoempire/csg-trade-history.http";
import type { TradeHistoryGateway } from "../../application/reconcile-trades/trade-history.gateway";
import type { SyncCursorsDao } from "../../application/reconcile-trades/sync-cursors.dao";
import type { AwaitedCreditsDao } from "../../application/alert-late-credits/awaited-credits.dao";
import type { LateCreditsWatcher } from "../../application/alert-late-credits/late-credits.watcher";
import type { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";
import type { TradeLockEndsReconciler } from "../../application/reconcile-trades/trade-lock-ends.reconciler";
import type { ActiveTradesGateway } from "../../application/reconcile-trades/active-trades.gateway";
import type { ActiveTradesReconciler } from "../../application/reconcile-trades/active-trades.reconciler";
import type { MissedSalesReconciler } from "../../application/reconcile-trades/missed-sales.reconciler";
import type { OpenSalesDao } from "../../application/reconcile-trades/open-sales.dao";
import type { TradeLocksDao } from "../../application/trade-locks.dao";
import type { TradeLockEndScheduler } from "../../infrastructure/controllers/trade-lock-end.scheduler";
import type { TradeReconciliationStartup } from "../../infrastructure/controllers/trade-reconciliation.startup";
import type { RebuildProjectionCommand } from "../../application/rebuild-projection/rebuild-projection.command";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { TradeRecordsDao } from "../../application/list-trade-records/trade-records.dao";
import type { CatalogDetailsGateway } from "../../application/list-trade-records/catalog-details.gateway";
import type { CoinCentsConverter } from "../../application/coin-cents.converter";
import type { ListTradeRecordsQuery } from "../../application/list-trade-records/list-trade-records.query";
import type { ListTradeRecordsResponse } from "../../application/list-trade-records/list-trade-records.response";
import type { TradeRecordDetailDao } from "../../application/get-trade-record/trade-record-detail.dao";
import type { GetTradeRecordQuery } from "../../application/get-trade-record/get-trade-record.query";
import type { GetTradeRecordResponse } from "../../application/get-trade-record/get-trade-record.response";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { OverduePurchasesDao } from "../../application/reconcile-trades/overdue-purchases.dao";
import type { FailedPurchasesDao } from "../../application/reconcile-trades/failed-purchases.dao";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import type { TradeRecordEventsDao } from "../../infrastructure/daos/trade-record-events.dao";
import type { TradeRecordsProjectionDao } from "../../infrastructure/daos/trade-records-projection.dao";
import type { TradeRecordEventMapper } from "../../infrastructure/persistence/trade-record-event.mapper";
import type { TradeRecordsProjectionRebuilder } from "../../infrastructure/projections/trade-records.projection-rebuilder";
import type { TradeRecordFailedEventsDao } from "../../infrastructure/daos/trade-record-failed-events.dao";
import type { DeferredCommandQueueInProcess } from "@/packages/infrastructure/deferred-command/deferred-command-queue.in-process";
import type { CommandBus } from "@/packages/application/command-bus";
import type { DeferredCommandFailures } from "@/packages/application/deferred-command-failures";
import type { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { TradeStepsReader } from "../../application/list-trade-steps/trade-steps.reader";
import type { UpcasterRegistry } from "@/packages/infrastructure/event-sourcing/upcaster-registry";

export const TRADE_RECORD_EVENTS_DAO = identifier<TradeRecordEventsDao>("TradeRecordEventsDao");
export const TRADE_RECORDS_PROJECTION_DAO = identifier<TradeRecordsProjectionDao>("TradeRecordsProjectionDao");
export const TRADE_RECORD_UPCASTERS = identifier<UpcasterRegistry>("TradeRecordUpcasters");
export const TRADE_RECORD_EVENT_MAPPER = identifier<TradeRecordEventMapper>("TradeRecordEventMapper");
export const TRADE_RECORD_REPOSITORY = identifier<TradeRecordRepository>("TradeRecordRepository");
export const TRADE_RECORDS_REBUILDER = identifier<TradeRecordsProjectionRebuilder>("TradeRecordsProjectionRebuilder");
export const TRADE_RECORD_FAILED_EVENTS_DAO = identifier<TradeRecordFailedEventsDao>("TradeRecordFailedEventsDao");
export const TRADE_RECORD_RETRY_POLICY = identifier<RetryPolicy>("TradeRecordRetryPolicy");
export const TRADE_RECORD_TIMER = identifier<Timer>("TradeRecordTimer");
export const TRADE_RECORD_COMMAND_QUEUE = identifier<DeferredCommandQueueInProcess>("TradeRecordCommandQueue");
export const AWAITED_CREDITS_DAO = identifier<AwaitedCreditsDao>("AwaitedCreditsDao");
export const LATE_CREDITS_WATCHER = identifier<LateCreditsWatcher>("LateCreditsWatcher");
export const TRADE_RECORD_FAILURES = identifier<DeferredCommandFailures>("TradeRecordFailures");
export const RECORD_PURCHASE_HANDLER = identifier<CommandHandler<RecordPurchaseCommand>>("RecordPurchaseHandler");
export const ABOVE_REFERENCE_HANDLER =
    identifier<CommandHandler<RecordAboveReferenceCommand>>("RecordAboveReferenceHandler");
export const PURCHASE_RECORD_OPENER = identifier<PurchaseRecordOpener>("PurchaseRecordOpener");
export const PURCHASE_CANCEL_HANDLER = identifier<CommandHandler<RecordPurchaseCancellationCommand>>(
    "RecordPurchaseCancellationHandler",
);
export const ON_PURCHASE_ENDED_RECORD = identifier<EventListener<PurchaseEndedEvent>>("OnPurchaseEndedRecord");
export const PURCHASE_REVERSAL_HANDLER = identifier<CommandHandler<RecordPurchaseReversalCommand>>(
    "RecordPurchaseReversalHandler",
);
export const RECORD_RECEIPT_HANDLER = identifier<CommandHandler<RecordReceiptCommand>>("RecordReceiptHandler");
export const RECORD_INSPECTION_HANDLER = identifier<CommandHandler<RecordInspectionCommand>>("RecordInspectionHandler");
export const TRADE_LOCK_END_ANNOUNCER = identifier<TradeLockEndAnnouncer>("TradeLockEndAnnouncer");
export const TRADE_LOCK_END_HANDLER =
    identifier<CommandHandler<RecordTradeLockEndCommand>>("RecordTradeLockEndHandler");
export const END_TRADE_LOCK_HANDLER = identifier<CommandHandler<EndTradeLockCommand>>("EndTradeLockHandler");
export const RECORD_LISTING_HANDLER = identifier<CommandHandler<RecordListingCommand>>("RecordListingHandler");
export const RECORD_SALE_HANDLER = identifier<CommandHandler<RecordSaleCommand>>("RecordSaleHandler");
export const RECORD_DELIVERY_HANDLER = identifier<CommandHandler<RecordDeliveryCommand>>("RecordDeliveryHandler");
export const RECORD_REVERSAL_WINDOW_HANDLER =
    identifier<CommandHandler<RecordReversalWindowCommand>>("RecordReversalWindowHandler");
export const RECORD_CREDIT_HANDLER = identifier<CommandHandler<RecordCreditCommand>>("RecordCreditHandler");
export const RECORD_DEPOSIT_ENDING_HANDLER =
    identifier<CommandHandler<RecordDepositEndingCommand>>("RecordDepositEndingHandler");
export const RECORD_PURCHASE_ATTEMPT_HANDLER =
    identifier<CommandHandler<RecordPurchaseAttemptCommand>>("RecordPurchaseAttemptHandler");
export const PURCHASE_ATTEMPTS_DAO = identifier<PurchaseAttemptsDao>("TradeRecordPurchaseAttemptsDao");
export const SET_COST_HANDLER = identifier<CommandHandler<SetCostCommand>>("SetCostHandler");
export const WRITE_NOTES_HANDLER = identifier<CommandHandler<WriteNotesCommand>>("WriteNotesHandler");
export const CSG_TRADE_HISTORY_HTTP = identifier<CsgTradeHistoryHttp>("CsgTradeHistoryHttp");
export const PACED_TRADE_HISTORY_HTTP = identifier<CsgTradeHistoryHttp>("PacedTradeHistoryHttp");
export const TRADE_RECORD_LOCKS_DAO = identifier<TradeLocksDao>("TradeRecordLocksDao");
export const ACTIVE_TRADES_GATEWAY = identifier<ActiveTradesGateway>("TradeRecordActiveTradesGateway");
export const ACTIVE_TRADES_RECONCILER = identifier<ActiveTradesReconciler>("ActiveTradesReconciler");
export const MISSED_SALES_RECONCILER = identifier<MissedSalesReconciler>("MissedSalesReconciler");
export const ON_CONNECTION_CHANGED_RECONCILE = identifier<EventListener<MarketConnectionChangedEvent>>(
    "OnMarketConnectionChangedReconcile",
);
export const TRADE_RECORD_OPEN_SALES_DAO = identifier<OpenSalesDao>("TradeRecordOpenSalesDao");
export const TRADE_LOCK_ENDS_RECONCILER = identifier<TradeLockEndsReconciler>("TradeLockEndsReconciler");
export const TRADE_LOCK_END_SCHEDULER = identifier<TradeLockEndScheduler>("TradeLockEndScheduler");
export const TRADE_HISTORY_GATEWAY = identifier<TradeHistoryGateway>("TradeHistoryGateway");
export const TRADE_RECORD_SYNC_CURSORS_DAO = identifier<SyncCursorsDao>("TradeRecordSyncCursorsDao");
export const TRADES_RECONCILER = identifier<TradesReconciler>("TradesReconciler");
export const TRADE_RECORD_FAILED_PURCHASES_DAO = identifier<FailedPurchasesDao>("TradeRecordFailedPurchasesDao");
export const TRADE_RECORD_OVERDUE_DAO = identifier<OverduePurchasesDao>("TradeRecordOverduePurchasesDao");
export const TRADE_HISTORY_PACE_TIMER = identifier<Timer>("TradeHistoryPaceTimer");
export const TRADE_RECONCILIATION_TIMER = identifier<Timer>("TradeReconciliationTimer");
export const TRADE_RECONCILIATION_STARTUP = identifier<TradeReconciliationStartup>("TradeReconciliationStartup");
export const REBUILD_PROJECTION_HANDLER =
    identifier<CommandHandler<RebuildProjectionCommand>>("RebuildProjectionHandler");
export const TRADE_RECORDS_DAO = identifier<TradeRecordsDao>("TradeRecordsDao");
export const TRADE_RECORD_CATALOG = identifier<CatalogDetailsGateway>("TradeRecordCatalogDetailsGateway");
export const LIST_TRADE_RECORDS_HANDLER =
    identifier<QueryHandler<ListTradeRecordsQuery, ListTradeRecordsResponse>>("ListTradeRecordsHandler");
export const TRADE_RECORD_DETAIL_DAO = identifier<TradeRecordDetailDao>("TradeRecordDetailDao");
export const GET_TRADE_RECORD_HANDLER =
    identifier<QueryHandler<GetTradeRecordQuery, GetTradeRecordResponse>>("GetTradeRecordHandler");
export const LIST_TRADE_RECORDS_CONTROLLER = identifier<HttpController>("ListTradeRecordsController");
export const GET_TRADE_RECORD_CONTROLLER = identifier<HttpController>("GetTradeRecordController");
export const SET_TRADE_RECORD_COST_CONTROLLER = identifier<HttpController>("SetTradeRecordCostController");
export const WRITE_TRADE_RECORD_NOTES_CONTROLLER = identifier<HttpController>("WriteTradeRecordNotesController");
export const TRADE_RECORD_COMMAND_BUS = identifier<CommandBus>("TradeRecordCommandBus");
export const COIN_CENTS_CONVERTER = identifier<CoinCentsConverter>("TradeRecordsCoinCentsConverter");
export const TRADE_STEPS_READER = identifier<TradeStepsReader>("TradeStepsReader");
