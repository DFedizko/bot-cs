import type { ContainerModuleLoadOptions } from "inversify";
import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import { ItemJudgedEvent } from "@/contexts/shared-kernel/events/item-judged.event";
import { BidAnsweredEvent } from "@/contexts/shared-kernel/events/bid-answered.event";
import { AuctionChangedEvent } from "@/contexts/shared-kernel/events/auction-changed.event";
import { AuctionEndedEvent } from "@/contexts/shared-kernel/events/auction-ended.event";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { DeliveryProgressedEvent } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import type { Logger } from "@/packages/application/logger";
import type { Event } from "@/packages/building-blocks/event";
import { ASYNC_EVENT_LISTENER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { ActivityLog } from "../../application/activity-log";
import {
    OnBotEventAppendActivity,
    type TranslateEvent,
} from "../../application/translate-event/on-bot-event-append-activity";
import {
    translateItemsSeen,
    translateConnection,
    translateItemJudged,
    translateBidAnswered,
    translateAuctionChanged,
    translateAuctionEnded,
} from "../../application/translate-event/bidding.translators";
import {
    translateAttempt,
    translateConfirmed,
    translateDelivery,
    translateReceived,
    translatePurchaseEnded,
} from "../../application/translate-event/receiving.translators";
import {
    translateDeposited,
    translateSold,
    translateOfferSent,
    translateOfferAccepted,
    translateOfferCancelled,
    translateReversible,
    translateCredited,
    translateDepositEnded,
} from "../../application/translate-event/selling.translators";
import { ACTIVITY_LOG } from "./activity.identifiers";

type EventClass<TEvent> = { readonly EVENT_NAME: string; readonly prototype: TEvent };
type Translation = { eventName: string; translate: TranslateEvent<Event<unknown>> };

const translation = <TEvent extends Event<unknown>>(
    { EVENT_NAME: eventName }: EventClass<TEvent>,
    translate: TranslateEvent<TEvent>,
): Translation => ({ eventName, translate: translate as TranslateEvent<Event<unknown>> });

const TRANSLATIONS: readonly Translation[] = [
    translation(ItemsSeenEvent, translateItemsSeen),
    translation(MarketConnectionChangedEvent, translateConnection),
    translation(ItemJudgedEvent, translateItemJudged),
    translation(BidAnsweredEvent, translateBidAnswered),
    translation(AuctionChangedEvent, translateAuctionChanged),
    translation(AuctionEndedEvent, translateAuctionEnded),
    translation(PurchaseAttemptedEvent, translateAttempt),
    translation(PurchaseConfirmedEvent, translateConfirmed),
    translation(DeliveryProgressedEvent, translateDelivery),
    translation(ItemReceivedEvent, translateReceived),
    translation(PurchaseEndedEvent, translatePurchaseEnded),
    translation(ItemDepositedEvent, translateDeposited),
    translation(ItemSoldEvent, translateSold),
    translation(SaleOfferSentEvent, translateOfferSent),
    translation(SaleOfferAcceptedEvent, translateOfferAccepted),
    translation(SaleOfferCancelledEvent, translateOfferCancelled),
    translation(DepositReversibleEvent, translateReversible),
    translation(DepositCreditedEvent, translateCredited),
    translation(DepositEndedEvent, translateDepositEnded),
];

export const bindActivityListeners = ({ bind }: ContainerModuleLoadOptions): void =>
    TRANSLATIONS.forEach(({ eventName, translate }) =>
        bind(ASYNC_EVENT_LISTENER)
            .toResolvedValue(
                (log: ActivityLog, logger: Logger) => new OnBotEventAppendActivity(eventName, translate, log, logger),
                [ACTIVITY_LOG, LOGGER],
            )
            .inSingletonScope(),
    );
