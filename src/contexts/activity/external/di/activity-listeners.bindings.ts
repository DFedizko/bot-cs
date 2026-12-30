import type { ContainerModuleLoadOptions } from "inversify";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { ASYNC_EVENT_LISTENER, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { OnMarketConnectionChangedChange } from "../../application/change-connection/on-market-connection-changed-change";
import { OnBiddingPauseChangedChange } from "../../application/change-pause/on-bidding-pause-changed-change";
import { OnAuctionEndedEnd } from "../../application/end-auction/on-auction-ended-end";
import { OnAuctionChangedFollow } from "../../application/follow-auction/on-auction-changed-follow";
import { OnItemsSeenNote } from "../../application/note-checked-items/on-items-seen-note";
import { OnBidAnsweredRecord } from "../../application/record-bid-answer/on-bid-answered-record";
import { OnItemJudgedRecord } from "../../application/record-decision/on-item-judged-record";
import { OnDeliveryProgressedRecord } from "../../application/record-purchase-step/on-delivery-progressed-record";
import { OnItemReceivedRecord } from "../../application/record-purchase-step/on-item-received-record";
import { OnPurchaseAttemptedRecord } from "../../application/record-purchase-step/on-purchase-attempted-record";
import { OnPurchaseConfirmedRecord } from "../../application/record-purchase-step/on-purchase-confirmed-record";
import { OnPurchaseEndedRecord } from "../../application/record-purchase-step/on-purchase-ended-record";
import { OnDepositCreditedRecord } from "../../application/record-sale-step/on-deposit-credited-record";
import { OnDepositEndedRecord } from "../../application/record-sale-step/on-deposit-ended-record";
import { OnDepositReversibleRecord } from "../../application/record-sale-step/on-deposit-reversible-record";
import { OnItemDepositedRecord } from "../../application/record-sale-step/on-item-deposited-record";
import { OnItemSoldRecord } from "../../application/record-sale-step/on-item-sold-record";
import { OnSaleOfferAcceptedRecord } from "../../application/record-sale-step/on-sale-offer-accepted-record";
import { OnSaleOfferCancelledRecord } from "../../application/record-sale-step/on-sale-offer-cancelled-record";
import { OnSaleOfferSentRecord } from "../../application/record-sale-step/on-sale-offer-sent-record";

const ACTIVITY_LISTENERS = [
    OnMarketConnectionChangedChange,
    OnBiddingPauseChangedChange,
    OnAuctionEndedEnd,
    OnAuctionChangedFollow,
    OnItemsSeenNote,
    OnBidAnsweredRecord,
    OnItemJudgedRecord,
    OnDeliveryProgressedRecord,
    OnItemReceivedRecord,
    OnPurchaseAttemptedRecord,
    OnPurchaseConfirmedRecord,
    OnPurchaseEndedRecord,
    OnDepositCreditedRecord,
    OnDepositEndedRecord,
    OnDepositReversibleRecord,
    OnItemDepositedRecord,
    OnItemSoldRecord,
    OnSaleOfferAcceptedRecord,
    OnSaleOfferCancelledRecord,
    OnSaleOfferSentRecord,
];

export const bindActivityListeners = ({ bind }: ContainerModuleLoadOptions): void =>
    ACTIVITY_LISTENERS.forEach((Listener) =>
        bind(ASYNC_EVENT_LISTENER)
            .toResolvedValue(
                (commandBus: CommandBus, logger: Logger) => new Listener(commandBus, logger),
                [COMMAND_BUS, LOGGER],
            )
            .inSingletonScope(),
    );
