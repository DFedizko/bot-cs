import type { DeliveryJournal, JournalVerdict } from "../delivery-journal";
import { DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { Delivery } from "../../domain/delivery/delivery";
import { OfferVerificationPolicy } from "../../domain/offer-verification/offer-verification-policy";
import type { OfferVerdict } from "../../domain/offer-verification/offer-verdict";
import { ReceivedOffer, type OfferItem } from "../../domain/offer-verification/received-offer";
import type { DeliveryRepository } from "../delivery.repository";
import { TradeId } from "../../domain/delivery/trade-id";
import { ACCEPT_OUTCOME, type AcceptOutcome, type OfferAcceptanceGateway } from "./offer-acceptance.gateway";
import type { ReceivedOffersGateway } from "./received-offers.gateway";
import { AcceptDeliveryOfferCommand } from "./accept-delivery-offer.command";
import { DeliveryOfferNotFoundEvent } from "./delivery-offer-not-found.event";
import { ScamOffersFoundEvent } from "./scam-offers-found.event";

const SINGLE_MATCH = 1;
const ANY_SELLER = "any";

type CheckedOffer = { offer: ReceivedOffer; verdict: OfferVerdict };

export class AcceptDeliveryOfferCommandHandler implements CommandHandler<AcceptDeliveryOfferCommand> {
    private readonly takenOffers = new Map<string, number>();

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
        if (!delivery.canTakeOffers())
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
        const matching = this.findMatching(delivery, checked);
        this.logger.debug(DELIVERY_LOG_EVENTS.OFFERS_CHECKED, {
            tradeId: delivery.getTradeId(),
            receivedOffers: checked.length,
            matchingOffers: matching.length,
        });
        if (matching.length !== SINGLE_MATCH) return this.reportNoMatch(delivery, matching.length, checked.length);
        await this.acceptOffer(delivery, matching[0]);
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

    private findMatching(delivery: Delivery, checked: CheckedOffer[]): ReceivedOffer[] {
        const free = checked
            .filter(({ offer, verdict }) => verdict.isAccepted() && !this.isTakenByOther(delivery, offer))
            .map(({ offer }) => offer);
        const exact = free.filter((offer) => offer.carriesAssetOf(delivery.getExpectedItem()));
        return exact.length > 0 ? exact : free;
    }

    private isTakenByOther(delivery: Delivery, offer: ReceivedOffer): boolean {
        const takenBy = this.takenOffers.get(offer.getId());
        return takenBy !== undefined && takenBy !== delivery.getTradeId();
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

    private async acceptOffer(delivery: Delivery, offer: ReceivedOffer): Promise<void> {
        const offerId = offer.getId();
        this.takenOffers.set(offerId, delivery.getTradeId());
        const outcome = await this.offerAcceptance.accept(delivery.getAccountId(), offerId, delivery.getTradeId());
        this.recordOutcome(delivery, offerId, outcome);
        await this.repository.save(delivery);
        await this.eventBus.publish(delivery.pullDomainEvents());
        this.journal.accepted(delivery.getTradeId(), offerId);
        this.logger.info(DELIVERY_LOG_EVENTS.OFFER_ACCEPTED, {
            tradeId: delivery.getTradeId(),
            accountId: delivery.getAccountId(),
            tradeOfferId: offerId,
            outcome,
            isIdenticalCopy: !offer.carriesAssetOf(delivery.getExpectedItem()),
            receivedItem: this.describeItem(offer.getItemsToReceive()[0]),
            expectedItem: this.describeItem(delivery.getExpectedItem().toPrimitives()),
        });
    }

    private recordOutcome(delivery: Delivery, offerId: string, outcome: AcceptOutcome): void {
        if (outcome === ACCEPT_OUTCOME.ON_HOLD) return delivery.holdOffer(offerId);
        delivery.acceptOffer(offerId, outcome === ACCEPT_OUTCOME.NEEDS_CONFIRMATION);
    }
}
