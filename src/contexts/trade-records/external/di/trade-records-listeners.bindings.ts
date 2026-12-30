import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import type { DeferredCommandQueue } from "@/packages/application/deferred-command-queue";
import { OnPurchaseAttemptedRecord } from "../../application/record-purchase-attempt/on-purchase-attempted-record";
import { OnPurchaseConfirmedRecord } from "../../application/record-purchase/on-purchase-confirmed-record";
import { OnPurchaseEndedRecordCancellation } from "../../application/record-purchase-cancellation/on-purchase-ended-record-cancellation";
import { OnItemReceivedRecord } from "../../application/record-receipt/on-item-received-record";
import { OnItemInspectedRecord } from "../../application/record-inspection/on-item-inspected-record";
import { OnItemDepositedRecord } from "../../application/record-listing/on-item-deposited-record";
import { OnItemSoldRecord } from "../../application/record-sale/on-item-sold-record";
import { OnSaleOfferAcceptedRecord } from "../../application/record-delivery/on-sale-offer-accepted-record";
import { OnDepositReversibleRecord } from "../../application/record-reversal-window/on-deposit-reversible-record";
import { OnDepositCreditedRecord } from "../../application/record-credit/on-deposit-credited-record";
import { OnDepositEndedRecord } from "../../application/record-deposit-ending/on-deposit-ended-record";
import { OnSaleOfferCancelledRecord } from "../../application/record-deposit-ending/on-sale-offer-cancelled-record";
import { ON_PURCHASE_ENDED_RECORD, TRADE_RECORD_COMMAND_QUEUE } from "./trade-records.identifiers";

const FACT_LISTENERS = [
    OnPurchaseAttemptedRecord,
    OnPurchaseConfirmedRecord,
    OnItemReceivedRecord,
    OnItemInspectedRecord,
    OnItemDepositedRecord,
    OnItemSoldRecord,
    OnSaleOfferAcceptedRecord,
    OnDepositReversibleRecord,
    OnDepositCreditedRecord,
    OnDepositEndedRecord,
    OnSaleOfferCancelledRecord,
];

export const bindTradeRecordListeners = ({ bind }: ContainerModuleLoadOptions): void => {
    FACT_LISTENERS.forEach((Listener) =>
        bind(ASYNC_EVENT_LISTENER)
            .toResolvedValue((queue: DeferredCommandQueue) => new Listener(queue), [TRADE_RECORD_COMMAND_QUEUE])
            .inSingletonScope(),
    );
    bind(ON_PURCHASE_ENDED_RECORD)
        .toResolvedValue(
            (queue: DeferredCommandQueue) => new OnPurchaseEndedRecordCancellation(queue),
            [TRADE_RECORD_COMMAND_QUEUE],
        )
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_PURCHASE_ENDED_RECORD);
};
