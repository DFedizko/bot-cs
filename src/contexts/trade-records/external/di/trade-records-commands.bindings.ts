import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, CLOCK, COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { Clock } from "@/packages/application/clock";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import { RecordPurchaseCommandHandler } from "../../application/record-purchase/record-purchase.command-handler";
import { PurchaseRecordOpener } from "../../application/record-purchase/purchase-record.opener";
import { RecordPurchaseCancellationCommandHandler } from "../../application/record-purchase-cancellation/record-purchase-cancellation.command-handler";
import { RecordAboveReferenceCommandHandler } from "../../application/record-above-reference/record-above-reference.command-handler";
import { RecordPurchaseReversalCommandHandler } from "../../application/record-purchase-reversal/record-purchase-reversal.command-handler";
import { RecordReceiptCommandHandler } from "../../application/record-receipt/record-receipt.command-handler";
import { RecordTradeLockEndCommandHandler } from "../../application/record-trade-lock-end/record-trade-lock-end.command-handler";
import { EndTradeLockCommandHandler } from "../../application/end-trade-lock/end-trade-lock.command-handler";
import { TradeLockEndAnnouncer } from "../../application/end-trade-lock/trade-lock-end.announcer";
import { RecordInspectionCommandHandler } from "../../application/record-inspection/record-inspection.command-handler";
import { RecordListingCommandHandler } from "../../application/record-listing/record-listing.command-handler";
import { RecordSaleCommandHandler } from "../../application/record-sale/record-sale.command-handler";
import { RecordDeliveryCommandHandler } from "../../application/record-delivery/record-delivery.command-handler";
import { RecordReversalWindowCommandHandler } from "../../application/record-reversal-window/record-reversal-window.command-handler";
import { RecordCreditCommandHandler } from "../../application/record-credit/record-credit.command-handler";
import { RecordDepositEndingCommandHandler } from "../../application/record-deposit-ending/record-deposit-ending.command-handler";
import { RecordPurchaseAttemptCommandHandler } from "../../application/record-purchase-attempt/record-purchase-attempt.command-handler";
import type { PurchaseAttemptsDao } from "../../application/purchase-attempts.dao";
import { TradeRecordPurchaseAttemptsDaoDrizzle } from "../daos/trade-record-purchase-attempts.dao.drizzle";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { SetCostCommandHandler } from "../../application/set-cost/set-cost.command-handler";
import { WriteNotesCommandHandler } from "../../application/write-notes/write-notes.command-handler";
import type { ProjectionRebuilder } from "../../application/rebuild-projection/projection.rebuilder";
import { RebuildProjectionCommandHandler } from "../../application/rebuild-projection/rebuild-projection.command-handler";
import {
    ABOVE_REFERENCE_HANDLER,
    END_TRADE_LOCK_HANDLER,
    PURCHASE_CANCEL_HANDLER,
    PURCHASE_RECORD_OPENER,
    PURCHASE_REVERSAL_HANDLER,
    REBUILD_PROJECTION_HANDLER,
    TRADE_RECORDS_REBUILDER,
    PURCHASE_ATTEMPTS_DAO,
    RECORD_PURCHASE_ATTEMPT_HANDLER,
    SET_COST_HANDLER,
    WRITE_NOTES_HANDLER,
    RECORD_CREDIT_HANDLER,
    RECORD_DELIVERY_HANDLER,
    RECORD_DEPOSIT_ENDING_HANDLER,
    RECORD_INSPECTION_HANDLER,
    RECORD_LISTING_HANDLER,
    RECORD_PURCHASE_HANDLER,
    RECORD_RECEIPT_HANDLER,
    RECORD_REVERSAL_WINDOW_HANDLER,
    RECORD_SALE_HANDLER,
    TRADE_LOCK_END_ANNOUNCER,
    TRADE_LOCK_END_HANDLER,
    TRADE_RECORD_REPOSITORY,
} from "./trade-records.identifiers";

type RecordingHandler = new (repository: TradeRecordRepository) => object;

const RECORDING_HANDLERS: [symbol, RecordingHandler][] = [
    [ABOVE_REFERENCE_HANDLER, RecordAboveReferenceCommandHandler],
    [PURCHASE_REVERSAL_HANDLER, RecordPurchaseReversalCommandHandler],
    [RECORD_RECEIPT_HANDLER, RecordReceiptCommandHandler],
    [TRADE_LOCK_END_HANDLER, RecordTradeLockEndCommandHandler],
    [RECORD_INSPECTION_HANDLER, RecordInspectionCommandHandler],
    [RECORD_SALE_HANDLER, RecordSaleCommandHandler],
    [RECORD_DELIVERY_HANDLER, RecordDeliveryCommandHandler],
    [RECORD_REVERSAL_WINDOW_HANDLER, RecordReversalWindowCommandHandler],
    [RECORD_CREDIT_HANDLER, RecordCreditCommandHandler],
    [RECORD_DEPOSIT_ENDING_HANDLER, RecordDepositEndingCommandHandler],
];

type EditingHandler = new (repository: TradeRecordRepository, clock: Clock) => object;

const EDITING_HANDLERS: [symbol, EditingHandler][] = [
    [SET_COST_HANDLER, SetCostCommandHandler],
    [WRITE_NOTES_HANDLER, WriteNotesCommandHandler],
];

type OpeningHandler = new (repository: TradeRecordRepository, opener: PurchaseRecordOpener) => object;

const OPENING_HANDLERS: [symbol, OpeningHandler][] = [
    [RECORD_PURCHASE_HANDLER, RecordPurchaseCommandHandler],
    [PURCHASE_CANCEL_HANDLER, RecordPurchaseCancellationCommandHandler],
];

type UnlockingHandler = new (repository: TradeRecordRepository, lockEnds: TradeLockEndAnnouncer) => object;

const UNLOCKING_HANDLERS: [symbol, UnlockingHandler][] = [
    [END_TRADE_LOCK_HANDLER, EndTradeLockCommandHandler],
    [RECORD_LISTING_HANDLER, RecordListingCommandHandler],
];

const bindUnlocking = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADE_LOCK_END_ANNOUNCER)
        .toResolvedValue((bus: EventBus) => new TradeLockEndAnnouncer(bus), [ASYNC_EVENT_BUS])
        .inSingletonScope();
    UNLOCKING_HANDLERS.forEach(([id, Handler]) => {
        bind(id as never)
            .toResolvedValue(
                (repository: TradeRecordRepository, lockEnds: TradeLockEndAnnouncer) =>
                    new Handler(repository, lockEnds),
                [TRADE_RECORD_REPOSITORY, TRADE_LOCK_END_ANNOUNCER],
            )
            .inSingletonScope();
        bind(COMMAND_HANDLER).toService(id as never);
    });
};

const bindPurchaseOrigins = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(PURCHASE_ATTEMPTS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordPurchaseAttemptsDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(RECORD_PURCHASE_ATTEMPT_HANDLER)
        .toResolvedValue(
            (attempts: PurchaseAttemptsDao, logger: Logger) =>
                new RecordPurchaseAttemptCommandHandler(attempts, logger),
            [PURCHASE_ATTEMPTS_DAO, LOGGER],
        )
        .inSingletonScope();
    bind(PURCHASE_RECORD_OPENER)
        .toResolvedValue(
            (repository: TradeRecordRepository, attempts: PurchaseAttemptsDao, logger: Logger) =>
                new PurchaseRecordOpener(repository, attempts, logger),
            [TRADE_RECORD_REPOSITORY, PURCHASE_ATTEMPTS_DAO, LOGGER],
        )
        .inSingletonScope();
    OPENING_HANDLERS.forEach(([id, Handler]) => {
        bind(id as never)
            .toResolvedValue(
                (repository: TradeRecordRepository, opener: PurchaseRecordOpener) => new Handler(repository, opener),
                [TRADE_RECORD_REPOSITORY, PURCHASE_RECORD_OPENER],
            )
            .inSingletonScope();
        bind(COMMAND_HANDLER).toService(id as never);
    });
    bind(COMMAND_HANDLER).toService(RECORD_PURCHASE_ATTEMPT_HANDLER);
};

export const bindTradeRecordCommands = (options: ContainerModuleLoadOptions): void => {
    const { bind } = options;
    bindPurchaseOrigins(options);
    bindUnlocking(options);
    bind(REBUILD_PROJECTION_HANDLER)
        .toResolvedValue(
            (rebuilder: ProjectionRebuilder) => new RebuildProjectionCommandHandler(rebuilder),
            [TRADE_RECORDS_REBUILDER],
        )
        .inSingletonScope();
    bind(COMMAND_HANDLER).toService(REBUILD_PROJECTION_HANDLER);
    EDITING_HANDLERS.forEach(([id, Handler]) => {
        bind(id as never)
            .toResolvedValue(
                (repository: TradeRecordRepository, clock: Clock) => new Handler(repository, clock),
                [TRADE_RECORD_REPOSITORY, CLOCK],
            )
            .inSingletonScope();
        bind(COMMAND_HANDLER).toService(id as never);
    });
    RECORDING_HANDLERS.forEach(([id, Handler]) => {
        bind(id as never)
            .toResolvedValue((repository: TradeRecordRepository) => new Handler(repository), [TRADE_RECORD_REPOSITORY])
            .inSingletonScope();
        bind(COMMAND_HANDLER).toService(id as never);
    });
};
