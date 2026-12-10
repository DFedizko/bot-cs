import type { ContainerModuleLoadOptions } from "inversify";
import { CLOCK, COMMAND_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { Clock } from "@/packages/application/clock";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import { RecordPurchaseCommandHandler } from "../../application/record-purchase/record-purchase.command-handler";
import { RecordReceiptCommandHandler } from "../../application/record-receipt/record-receipt.command-handler";
import { RecordListingCommandHandler } from "../../application/record-listing/record-listing.command-handler";
import { RecordSaleCommandHandler } from "../../application/record-sale/record-sale.command-handler";
import { RecordDeliveryCommandHandler } from "../../application/record-delivery/record-delivery.command-handler";
import { RecordReversalWindowCommandHandler } from "../../application/record-reversal-window/record-reversal-window.command-handler";
import { RecordCreditCommandHandler } from "../../application/record-credit/record-credit.command-handler";
import { RecordDepositEndingCommandHandler } from "../../application/record-deposit-ending/record-deposit-ending.command-handler";
import { RecordManualPurchaseCommandHandler } from "../../application/record-manual-purchase/record-manual-purchase.command-handler";
import { SetCostCommandHandler } from "../../application/set-cost/set-cost.command-handler";
import { WriteNotesCommandHandler } from "../../application/write-notes/write-notes.command-handler";
import type { ProjectionRebuilder } from "../../application/rebuild-projection/projection.rebuilder";
import { RebuildProjectionCommandHandler } from "../../application/rebuild-projection/rebuild-projection.command-handler";
import {
    REBUILD_PROJECTION_HANDLER,
    TRADE_RECORDS_REBUILDER,
    RECORD_MANUAL_PURCHASE_HANDLER,
    SET_COST_HANDLER,
    WRITE_NOTES_HANDLER,
    RECORD_CREDIT_HANDLER,
    RECORD_DELIVERY_HANDLER,
    RECORD_DEPOSIT_ENDING_HANDLER,
    RECORD_LISTING_HANDLER,
    RECORD_PURCHASE_HANDLER,
    RECORD_RECEIPT_HANDLER,
    RECORD_REVERSAL_WINDOW_HANDLER,
    RECORD_SALE_HANDLER,
    TRADE_RECORD_REPOSITORY,
} from "./trade-records.identifiers";

type RecordingHandler = new (repository: TradeRecordRepository) => object;

const RECORDING_HANDLERS: [symbol, RecordingHandler][] = [
    [RECORD_PURCHASE_HANDLER, RecordPurchaseCommandHandler],
    [RECORD_LISTING_HANDLER, RecordListingCommandHandler],
    [RECORD_RECEIPT_HANDLER, RecordReceiptCommandHandler],
    [RECORD_SALE_HANDLER, RecordSaleCommandHandler],
    [RECORD_DELIVERY_HANDLER, RecordDeliveryCommandHandler],
    [RECORD_REVERSAL_WINDOW_HANDLER, RecordReversalWindowCommandHandler],
    [RECORD_CREDIT_HANDLER, RecordCreditCommandHandler],
    [RECORD_DEPOSIT_ENDING_HANDLER, RecordDepositEndingCommandHandler],
    [RECORD_MANUAL_PURCHASE_HANDLER, RecordManualPurchaseCommandHandler],
];

type EditingHandler = new (repository: TradeRecordRepository, clock: Clock) => object;

const EDITING_HANDLERS: [symbol, EditingHandler][] = [
    [SET_COST_HANDLER, SetCostCommandHandler],
    [WRITE_NOTES_HANDLER, WriteNotesCommandHandler],
];

export const bindTradeRecordCommands = ({ bind }: ContainerModuleLoadOptions): void => {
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
