import type { DeliveryJournal, JournalVerdict } from "../delivery-journal";
import { DELIVERY_ALERT, DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { LogFields, Logger } from "@/packages/application/logger";
import type { Delivery } from "../../domain/delivery/delivery";
import { OfferVerificationPolicy } from "../../domain/offer-verification/offer-verification-policy";
import { OfferMatcher } from "../../domain/offer-verification/offer-matcher";
import type { OfferVerdict } from "../../domain/offer-verification/offer-verdict";
import { ReceivedOffer, type OfferItem } from "../../domain/offer-verification/received-offer";
import type { DeliveryRepository } from "../delivery.repository";
import { TradeId } from "../../domain/delivery/trade-id";
import { ACCEPT_OUTCOME, type AcceptOutcome, type OfferAcceptanceGateway } from "./offer-acceptance.gateway";
import type { ReceivedOffersGateway } from "./received-offers.gateway";
import { AcceptDeliveryOfferCommand } from "./accept-delivery-offer.command";
import { AcceptRefusedError } from "./errors/accept-refused.error";
import { DeliveryOfferNotFoundEvent } from "./delivery-offer-not-found.event";
import { ScamOffersFoundEvent } from "./scam-offers-found.event";

const ANY_SELLER = "any";
const REFUSALS_BEFORE_ALERT = 3;

type AskSteam = (offerId: string) => Promise<AcceptOutcome | undefined>;
type CheckedOffer = { offer: ReceivedOffer; verdict: OfferVerdict };

export class AcceptDeliveryOfferCommandHandler implements CommandHandler<AcceptDeliveryOfferCommand> {
    private readonly unanswered = new Map<number, ReceivedOffer>();
    private readonly refusals = new Map<number, number>();

    constructor(
        private readonly repository: DeliveryRepository,
        private readonly receivedOffers: ReceivedOffersGateway,
        private readonly offerAcceptance: OfferAcceptanceGateway,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
        private readonly journal: DeliveryJournal,
    ) {}

    subscribedTo(): string {
        return AcceptDeliveryOfferCommand.COMMAND_NAME;
    }

    async handle(command: AcceptDeliveryOfferCommand): Promise<void> {
        const delivery = await this.repository.getByTradeId(new TradeId(command.tradeId));
        if (!delivery.canTakeOffers() || delivery.isSellerBanned())
            return this.logger.debug(DELIVERY_LOG_EVENTS.NOTHING_TO_ACCEPT, {
                tradeId: command.tradeId,
                status: delivery.getStatus(),
            });
        const checked = await this.verifyReceivedOffers(delivery);
        const verdicts = checked.map(({ verdict }) => verdict);
        this.journal.checked(
            delivery.getTradeId(),
            verdicts.map((verdict) => this.toJournal(verdict)),
        );
        await this.reportScamOffers(delivery, verdicts);
        checked
            .filter(({ verdict }) => !verdict.isAccepted())
            .forEach((rejected) => this.logRejection(delivery, rejected));
        const purchases = await this.repository.findByAccount(delivery.getAccountId());
        if (delivery.isEndedByMarket()) return;
        const matcher = OfferMatcher.forDelivery(delivery, purchases);
        if (await this.settleUnanswered(delivery, matcher, checked)) return;
        if (delivery.isEndedByMarket()) return;
        const passing = checked.filter(({ verdict }) => verdict.isAccepted()).map(({ offer }) => offer);
        const free = this.findFree(delivery, matcher, passing);
        this.logger.debug(DELIVERY_LOG_EVENTS.OFFERS_CHECKED, {
            tradeId: delivery.getTradeId(),
            receivedOffers: checked.length,
            matchingOffers: free.length,
        });
        const chosen = matcher.choose(free, passing);
        if (!chosen) return this.reportNoMatch(delivery, free.length, checked.length);
        await this.acceptOffer(delivery, chosen, command.deadline);
    }

    private async verifyReceivedOffers(delivery: Delivery): Promise<CheckedOffer[]> {
        const offers = await this.receivedOffers.listReceivedActive(delivery.getAccountId(), delivery.getTradeId());
        const policy = OfferVerificationPolicy.forDelivery(delivery);
        return offers.map((dto) => this.checkOffer(policy, ReceivedOffer.create(dto)));
    }

    private checkOffer(policy: OfferVerificationPolicy, offer: ReceivedOffer): CheckedOffer {
        return { offer, verdict: policy.verify(offer) };
    }

    private async reportScamOffers(delivery: Delivery, verdicts: OfferVerdict[]): Promise<void> {
        const scams = verdicts.filter((verdict) => verdict.shouldBeCancelled());
        if (scams.length === 0) return;
        await this.eventBus.publish([
            new ScamOffersFoundEvent({
                tradeId: delivery.getTradeId(),
                accountId: delivery.getAccountId(),
                offers: scams.map((verdict) => ({ offerId: verdict.getOfferId(), reasons: [...verdict.getReasons()] })),
            }),
        ]);
    }

    private toJournal(verdict: OfferVerdict): JournalVerdict {
        return { offerId: verdict.getOfferId(), accepted: verdict.isAccepted(), reasons: [...verdict.getReasons()] };
    }

    private logRejection(delivery: Delivery, { offer, verdict }: CheckedOffer): void {
        this.logger.info(DELIVERY_LOG_EVENTS.OFFER_REJECTED, {
            tradeId: delivery.getTradeId(),
            tradeOfferId: verdict.getOfferId(),
            reasons: [...verdict.getReasons()],
            partnerSteamId: offer.getPartnerSteamId(),
            itemsToReceive: offer.getItemsToReceive().map((item) => this.describeItem(item)),
            itemsToGive: offer.getItemsToGive().map((item) => this.describeItem(item)),
            expectedItem: this.describeItem(delivery.getExpectedItem().toPrimitives()),
            expectedSeller: delivery.getSellerSteamId() ?? ANY_SELLER,
        });
    }

    private describeItem(item: Pick<OfferItem, "assetId" | "appId">): string {
        return `${item.assetId}@${item.appId}`;
    }

    private async settleUnanswered(
        delivery: Delivery,
        matcher: OfferMatcher,
        checked: CheckedOffer[],
    ): Promise<boolean> {
        const offer = this.unanswered.get(delivery.getTradeId());
        if (!offer) return false;
        const isStillOpen = checked.some((listed) => listed.offer.getId() === offer.getId());
        if (!isStillOpen && !matcher.isReserved(offer)) return this.recoverOffer(delivery, offer);
        this.unanswered.delete(delivery.getTradeId());
        return false;
    }

    private recoverOffer(delivery: Delivery, offer: ReceivedOffer): Promise<boolean> {
        return this.takeOffer(delivery, offer, (offerId) =>
            this.offerAcceptance.findOutcome(delivery.getAccountId(), offerId, delivery.getTradeId()),
        );
    }

    private findFree(delivery: Delivery, matcher: OfferMatcher, passing: ReceivedOffer[]): ReceivedOffer[] {
        passing
            .filter((offer) => matcher.isReserved(offer))
            .forEach((reserved) => this.logReserved(delivery, reserved));
        return passing.filter((offer) => !matcher.isReserved(offer));
    }

    private logReserved(delivery: Delivery, offer: ReceivedOffer): void {
        this.logger.debug(DELIVERY_LOG_EVENTS.OFFER_RESERVED, {
            tradeId: delivery.getTradeId(),
            tradeOfferId: offer.getId(),
        });
    }

    private async reportNoMatch(delivery: Delivery, matchingOffers: number, receivedOffers: number): Promise<void> {
        this.logger.info(DELIVERY_LOG_EVENTS.NO_SINGLE_MATCH, {
            tradeId: delivery.getTradeId(),
            matchingOffers,
            receivedOffers,
        });
        await this.eventBus.publish([
            new DeliveryOfferNotFoundEvent({
                tradeId: delivery.getTradeId(),
                accountId: delivery.getAccountId(),
                matchingOffers,
            }),
        ]);
    }

    private async acceptOffer(delivery: Delivery, offer: ReceivedOffer, deadline?: string): Promise<void> {
        try {
            await this.takeOffer(delivery, offer, (offerId) =>
                this.offerAcceptance.accept(delivery.getAccountId(), offerId, delivery.getTradeId()),
            );
            this.refusals.delete(delivery.getTradeId());
            if (delivery.isSellerBanned()) this.alert(DELIVERY_LOG_EVENTS.SELLER_BANNED, delivery, offer, { deadline });
        } catch (error) {
            if (error instanceof AcceptRefusedError) this.countRefusal(delivery, offer, error, deadline);
            throw error;
        }
    }

    private countRefusal(
        delivery: Delivery,
        offer: ReceivedOffer,
        { message }: AcceptRefusedError,
        deadline?: string,
    ): void {
        const refusals = (this.refusals.get(delivery.getTradeId()) ?? 0) + 1;
        this.refusals.set(delivery.getTradeId(), refusals);
        if (refusals !== REFUSALS_BEFORE_ALERT) return;
        this.alert(DELIVERY_LOG_EVENTS.ACCEPT_REFUSED, delivery, offer, { steamMessage: message, deadline });
    }

    private alert(event: string, delivery: Delivery, offer: ReceivedOffer, details: LogFields): void {
        this.logger.error(event, {
            tradeId: delivery.getTradeId(),
            accountId: delivery.getAccountId(),
            tradeOfferId: offer.getId(),
            itemName: delivery.getExpectedItem().toPrimitives().marketName,
            sellerSteamId: offer.getPartnerSteamId(),
            ...details,
            alert: DELIVERY_ALERT,
        });
    }

    private async takeOffer(delivery: Delivery, offer: ReceivedOffer, ask: AskSteam): Promise<boolean> {
        delivery.startAccepting(offer.getId());
        this.unanswered.set(delivery.getTradeId(), offer);
        try {
            const outcome = await ask(offer.getId());
            this.unanswered.delete(delivery.getTradeId());
            if (!outcome) return false;
            this.recordOutcome(delivery, offer.getId(), outcome);
            await this.repository.save(delivery);
            await this.eventBus.publish(delivery.pullDomainEvents());
            this.logOutcome(delivery, offer, outcome);
            return true;
        } finally {
            delivery.stopAccepting();
        }
    }

    private recordOutcome(delivery: Delivery, offerId: string, outcome: AcceptOutcome): void {
        if (outcome === ACCEPT_OUTCOME.SELLER_BANNED) return delivery.noteSellerBan();
        if (outcome === ACCEPT_OUTCOME.ON_HOLD) return delivery.holdOffer(offerId);
        delivery.acceptOffer(offerId, outcome === ACCEPT_OUTCOME.NEEDS_CONFIRMATION);
    }

    private logOutcome(delivery: Delivery, offer: ReceivedOffer, outcome: AcceptOutcome): void {
        if (outcome === ACCEPT_OUTCOME.SELLER_BANNED) return;
        this.journal.accepted(delivery.getTradeId(), offer.getId());
        this.logger.info(DELIVERY_LOG_EVENTS.OFFER_ACCEPTED, {
            tradeId: delivery.getTradeId(),
            accountId: delivery.getAccountId(),
            tradeOfferId: offer.getId(),
            outcome,
            isIdenticalCopy: !offer.carriesAssetOf(delivery.getExpectedItem()),
            receivedItem: this.describeItem(offer.getItemsToReceive()[0]),
            expectedItem: this.describeItem(delivery.getExpectedItem().toPrimitives()),
        });
    }
}
