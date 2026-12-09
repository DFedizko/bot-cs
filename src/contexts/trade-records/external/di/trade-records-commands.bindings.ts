import type { ContainerModuleLoadOptions } from "inversify";
import { COMMAND_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import { TradeRecordLookup } from "../../application/trade-record.lookup";
import type { TradeRecordUpdater } from "../../application/trade-record.updater";
import { RecordPurchaseCommandHandler } from "../../application/record-purchase/record-purchase.command-handler";
import { RecordReceiptCommandHandler } from "../../application/record-receipt/record-receipt.command-handler";
import { RecordListingCommandHandler } from "../../application/record-listing/record-listing.command-handler";
import { RecordSaleCommandHandler } from "../../application/record-sale/record-sale.command-handler";
import { RecordDeliveryCommandHandler } from "../../application/record-delivery/record-delivery.command-handler";
import { RecordReversalWindowCommandHandler } from "../../application/record-reversal-window/record-reversal-window.command-handler";
import { RecordCreditCommandHandler } from "../../application/record-credit/record-credit.command-handler";
import { RecordDepositEndingCommandHandler } from "../../application/record-deposit-ending/record-deposit-ending.command-handler";
import {
    RECORD_CREDIT_HANDLER,
    RECORD_DELIVERY_HANDLER,
    RECORD_DEPOSIT_ENDING_HANDLER,
    RECORD_LISTING_HANDLER,
    RECORD_PURCHASE_HANDLER,
    RECORD_RECEIPT_HANDLER,
    RECORD_REVERSAL_WINDOW_HANDLER,
    RECORD_SALE_HANDLER,
    TRADE_RECORD_LOOKUP,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_UPDATER,
} from "./trade-records.identifiers";

type LookupHandler = new (lookup: TradeRecordLookup, updater: TradeRecordUpdater) => object;

const LOOKUP_HANDLERS: [symbol, LookupHandler][] = [
    [RECORD_RECEIPT_HANDLER, RecordReceiptCommandHandler],
    [RECORD_SALE_HANDLER, RecordSaleCommandHandler],
    [RECORD_DELIVERY_HANDLER, RecordDeliveryCommandHandler],
    [RECORD_REVERSAL_WINDOW_HANDLER, RecordReversalWindowCommandHandler],
    [RECORD_CREDIT_HANDLER, RecordCreditCommandHandler],
    [RECORD_DEPOSIT_ENDING_HANDLER, RecordDepositEndingCommandHandler],
];

const COMMAND_HANDLERS = [RECORD_PURCHASE_HANDLER, RECORD_LISTING_HANDLER, ...LOOKUP_HANDLERS.map(([id]) => id)];

export const bindTradeRecordCommands = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADE_RECORD_LOOKUP)
        .toResolvedValue(
            (repository: TradeRecordRepository) => new TradeRecordLookup(repository),
            [TRADE_RECORD_REPOSITORY],
        )
        .inSingletonScope();
    bind(RECORD_PURCHASE_HANDLER)
        .toResolvedValue(
            (repository: TradeRecordRepository, updater: TradeRecordUpdater) =>
                new RecordPurchaseCommandHandler(repository, updater),
            [TRADE_RECORD_REPOSITORY, TRADE_RECORD_UPDATER],
        )
        .inSingletonScope();
    bind(RECORD_LISTING_HANDLER)
        .toResolvedValue(
            (repository: TradeRecordRepository, updater: TradeRecordUpdater) =>
                new RecordListingCommandHandler(repository, updater),
            [TRADE_RECORD_REPOSITORY, TRADE_RECORD_UPDATER],
        )
        .inSingletonScope();
    LOOKUP_HANDLERS.forEach(([id, Handler]) =>
        bind(id as never)
            .toResolvedValue(
                (lookup: TradeRecordLookup, updater: TradeRecordUpdater) => new Handler(lookup, updater),
                [TRADE_RECORD_LOOKUP, TRADE_RECORD_UPDATER],
            )
            .inSingletonScope(),
    );
    COMMAND_HANDLERS.forEach((handler) => bind(COMMAND_HANDLER).toService(handler as never));
};
