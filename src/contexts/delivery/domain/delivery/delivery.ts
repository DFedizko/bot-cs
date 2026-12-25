import { AggregateRoot } from "@/packages/building-blocks/aggregate-root";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { DeliveryFailureReason } from "./delivery-failure-reason";
import { ALLOWED_TRANSITIONS, DeliveryStatus } from "./delivery-status";
import { ExpectedItem, type ExpectedItemProps } from "./expected-item";
import { InvalidDeliveryTransitionError } from "./errors/invalid-delivery-transition.error";
import { MissingAcceptedOfferError } from "./errors/missing-accepted-offer.error";
import { SteamId } from "./steam-id";
import { TradeId } from "./trade-id";
import { TradeOfferId } from "./trade-offer-id";
import type { DeliveryIdentity } from "./events/delivery-identity";
import { DeliveryStartedEvent } from "./events/delivery-started.event";
import { TradeOfferAcceptedEvent } from "./events/trade-offer-accepted.event";
import { DeliveryConfirmedEvent } from "./events/delivery-confirmed.event";
import { DeliveryReceivedEvent } from "./events/delivery-received.event";
import { DeliveryDisputedEvent } from "./events/delivery-disputed.event";
import { DeliveryFailedEvent } from "./events/delivery-failed.event";
import { DeliveryCancelledEvent } from "./events/delivery-cancelled.event";

export type DeliveryProps = {
    tradeId: number;
    tradeOfferId: number;
    accountId: number;
    expectedItem: ExpectedItemProps;
    sellerSteamId?: string;
};

export type DeliveryPrimitives = DeliveryProps & {
    status: DeliveryStatus;
    acceptedOfferId?: string;
    needsConfirmation: boolean;
};

const OFFER_TAKING_STATUSES = [DeliveryStatus.AWAITING_OFFER, DeliveryStatus.DISPUTED];

export class Delivery extends AggregateRoot<TradeId> {
    private status = DeliveryStatus.AWAITING_OFFER;
    private acceptedOfferId?: string;
    private confirmationNeeded = false;
    private acceptingOfferId?: string;
    private arrivedOfferId?: string;
    private completedByMarket = false;
    private cancelledByMarket = false;

    private constructor(
        id: TradeId,
        private readonly tradeOfferId: TradeOfferId,
        private readonly accountId: AccountId,
        private readonly expectedItem: ExpectedItem,
        private readonly sellerSteamId?: SteamId,
    ) {
        super(id);
    }

    static start(props: DeliveryProps): Delivery {
        const delivery = new Delivery(
            new TradeId(props.tradeId),
            new TradeOfferId(props.tradeOfferId),
            new AccountId(props.accountId),
            ExpectedItem.create(props.expectedItem),
            props.sellerSteamId === undefined ? undefined : new SteamId(props.sellerSteamId),
        );
        delivery.record(new DeliveryStartedEvent(delivery.id, delivery.identify()));
        return delivery;
    }

    getTradeId(): number {
        return this.id.getValue();
    }

    getTradeOfferId(): number {
        return this.tradeOfferId.getValue();
    }

    getAccountId(): number {
        return this.accountId.getValue();
    }

    getStatus(): DeliveryStatus {
        return this.status;
    }

    getExpectedItem(): ExpectedItem {
        return this.expectedItem;
    }

    getSellerSteamId(): string | undefined {
        return this.sellerSteamId?.getValue();
    }

    isSamePurchaseAs(other: Delivery): boolean {
        const seller = this.getSellerSteamId();
        const isSameSeller = seller !== undefined && seller === other.getSellerSteamId();
        return isSameSeller && this.expectedItem.isSameItemAs(other.expectedItem);
    }

    getAcceptedOfferId(): string | undefined {
        return this.acceptedOfferId;
    }

    canTakeOffers(): boolean {
        return OFFER_TAKING_STATUSES.includes(this.status);
    }

    isAwaitingOffer(): boolean {
        return this.status === DeliveryStatus.AWAITING_OFFER;
    }

    isOpen(): boolean {
        return this.isAwaitingOffer() && !this.isEndedByMarket();
    }

    isEndedByMarket(): boolean {
        return this.completedByMarket || this.cancelledByMarket;
    }

    mayOwnArrivedItem(): boolean {
        return this.canTakeOffers() && !this.cancelledByMarket;
    }

    wasCompletedWithoutUs(): boolean {
        return this.canTakeOffers() && this.completedByMarket;
    }

    isAcceptingOffer(): boolean {
        return this.acceptingOfferId !== undefined;
    }

    holdsOffer(offerId: string): boolean {
        return this.acceptingOfferId === offerId || this.acceptedOfferId === offerId;
    }

    canBeDisputed(): boolean {
        return this.isOpen() && !this.isAcceptingOffer();
    }

    canBeConfirmed(): boolean {
        return this.status === DeliveryStatus.OFFER_ACCEPTED;
    }

    canBeMarkedReceived(): boolean {
        return this.status === DeliveryStatus.CONFIRMED && !this.cancelledByMarket;
    }

    needsConfirmation(): boolean {
        return this.confirmationNeeded;
    }

    completeByMarket(): void {
        this.completedByMarket = true;
    }

    cancelByMarket(): void {
        this.cancelledByMarket = true;
    }

    knowsArrival(offerId: string): boolean {
        return this.arrivedOfferId === offerId;
    }

    noteArrival(offerId: string): void {
        this.arrivedOfferId = offerId;
    }

    startAccepting(offerId: string): void {
        this.acceptingOfferId = offerId;
    }

    stopAccepting(): void {
        this.acceptingOfferId = undefined;
    }

    acceptOffer(offerId: string, needsConfirmation: boolean): void {
        this.moveTo(DeliveryStatus.OFFER_ACCEPTED);
        this.acceptedOfferId = offerId;
        this.confirmationNeeded = needsConfirmation;
        this.record(new TradeOfferAcceptedEvent(this.id, { ...this.identify(), offerId, needsConfirmation }));
    }

    holdOffer(offerId: string): void {
        this.moveTo(DeliveryStatus.FAILED);
        this.acceptedOfferId = offerId;
        this.recordFailure(DeliveryFailureReason.TRADE_HOLD);
    }

    stopAtTradeBan(offerId: string): void {
        this.moveTo(DeliveryStatus.FAILED);
        this.acceptedOfferId = offerId;
        this.recordFailure(DeliveryFailureReason.TRADE_BAN);
    }

    confirm(): void {
        this.ensureCanMoveTo(DeliveryStatus.CONFIRMED);
        const offerId = this.offerId();
        this.moveTo(DeliveryStatus.CONFIRMED);
        this.record(new DeliveryConfirmedEvent(this.id, { ...this.identify(), offerId }));
    }

    markReceived(): void {
        this.ensureCanMoveTo(DeliveryStatus.RECEIVED);
        const offerId = this.offerId();
        this.moveTo(DeliveryStatus.RECEIVED);
        this.record(new DeliveryReceivedEvent(this.id, { ...this.identify(), offerId }));
    }

    dispute(): void {
        this.moveTo(DeliveryStatus.DISPUTED);
        this.record(new DeliveryDisputedEvent(this.id, this.identify()));
    }

    fail(reason: DeliveryFailureReason): void {
        this.moveTo(DeliveryStatus.FAILED);
        this.recordFailure(reason);
    }

    cancel(): void {
        this.moveTo(DeliveryStatus.CANCELLED);
        this.record(new DeliveryCancelledEvent(this.id, this.identify()));
    }

    toPrimitives(): DeliveryPrimitives {
        return {
            ...this.identify(),
            expectedItem: this.expectedItem.toPrimitives(),
            sellerSteamId: this.getSellerSteamId(),
            status: this.status,
            acceptedOfferId: this.acceptedOfferId,
            needsConfirmation: this.confirmationNeeded,
        };
    }

    private identify(): DeliveryIdentity {
        return { tradeId: this.getTradeId(), tradeOfferId: this.getTradeOfferId(), accountId: this.getAccountId() };
    }

    private offerId(): string {
        if (this.acceptedOfferId === undefined) throw new MissingAcceptedOfferError(this.getTradeId());
        return this.acceptedOfferId;
    }

    private recordFailure(reason: DeliveryFailureReason): void {
        this.record(new DeliveryFailedEvent(this.id, { ...this.identify(), offerId: this.acceptedOfferId, reason }));
    }

    private moveTo(next: DeliveryStatus): void {
        this.ensureCanMoveTo(next);
        this.status = next;
    }

    private ensureCanMoveTo(next: DeliveryStatus): void {
        if (!ALLOWED_TRANSITIONS[this.status].includes(next))
            throw new InvalidDeliveryTransitionError(this.status, next);
    }
}
